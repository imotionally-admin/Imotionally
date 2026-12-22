import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { createOrderQuote } from "@/lib/checkout/orderPricing";
import { getCheckoutConfig } from "@/lib/checkout/config";
import { INDIA_STATES } from "@/lib/data/indiaStates";

const checkoutRequestSchema = z.object({
  idempotencyKey: z.uuid(),
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.email().max(254),
    phone: z.string().regex(/^(?:\+91[\s-]?)?[6-9]\d{9}$/),
  }),
  address: z.object({
    line1: z.string().trim().min(3).max(160),
    line2: z.string().trim().max(160).optional().default(""),
    city: z.string().trim().min(2).max(80),
    state: z
      .string()
      .trim()
      .refine((value) => INDIA_STATES.includes(value), "Select an Indian state or territory."),
    postalCode: z.string().regex(/^[1-9]\d{5}$/),
  }),
  shippingMethod: z.string().min(1).max(40),
  lines: z.array(z.unknown()).min(1).max(20),
});

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonicalize(value[key])]),
  );
}

function hashRequest(value) {
  return createHash("sha256")
    .update(JSON.stringify(canonicalize(value)))
    .digest("hex");
}

async function getVerifiedUser(request, auth) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  try {
    return await auth.verifyIdToken(match[1], true);
  } catch {
    return null;
  }
}

function toClientOrder(order, keyId, contact) {
  return {
    orderId: order.orderId,
    razorpayOrderId: order.razorpayOrderId,
    keyId,
    amountPaise: order.amountPaise,
    currency: "INR",
    contact,
    totals: order.totals,
    shippingMethod: order.shippingMethod,
  };
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Check your contact, delivery, and cart details.", 400);
  }

  let config;
  try {
    config = getCheckoutConfig();
  } catch {
    return jsonError("Checkout settings are invalid. Contact the store team.", 503);
  }
  if (!config.configured) {
    return Response.json(
      {
        error: "Checkout is not ready. Server integrations and tax/shipping settings need configuration.",
        missing: config.missing,
      },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  try {
    const { auth, db } = getFirebaseAdmin();
    const user = await getVerifiedUser(request, auth);
    if (!user) return jsonError("Sign in as a guest or account holder to checkout.", 401);

    const input = parsed.data;
    let quote;
    try {
      quote = createOrderQuote(input.lines, input.shippingMethod, config);
    } catch (error) {
      return jsonError(
        error instanceof Error ? error.message : "The cart could not be priced.",
        400,
      );
    }
    if (quote.totals.totalPaise < 100) {
      return jsonError("The order total is below the supported payment amount.", 400);
    }

    const normalizedOrder = {
      userId: user.uid,
      contact: {
        name: input.contact.name,
        email: input.contact.email.toLowerCase(),
        phone: input.contact.phone,
      },
      address: {
        ...input.address,
        country: "IN",
      },
      shippingMethod: config.shippingMethod,
      items: quote.items,
      subtotalPaise: quote.subtotalPaise,
      discountPaise: quote.discountPaise,
      totals: quote.totals,
    };
    const requestHash = hashRequest(normalizedOrder);
    const requestRef = db
      .collection("checkoutRequests")
      .doc(`${user.uid}_${input.idempotencyKey}`);
    const reservation = await db.runTransaction(async (transaction) => {
      const existingSnapshot = await transaction.get(requestRef);
      if (existingSnapshot.exists) {
        const existing = existingSnapshot.data();
        if (existing.requestHash !== requestHash) return { status: "conflict" };
        if (existing.status === "ready") {
          return {
            status: "ready",
            orderId: existing.orderId,
            razorpayOrderId: existing.razorpayOrderId,
            amountPaise: existing.amountPaise,
            totals: existing.totals,
            shippingMethod: existing.shippingMethod,
          };
        }
        return { status: "in-progress" };
      }

      transaction.create(requestRef, {
        userId: user.uid,
        requestHash,
        idempotencyKey: input.idempotencyKey,
        status: "creating",
        createdAt: FieldValue.serverTimestamp(),
      });
      return { status: "created" };
    });

    if (reservation.status === "conflict") {
      return jsonError("This checkout attempt was already used for different details.", 409);
    }
    if (reservation.status === "in-progress") {
      return jsonError("This checkout attempt is already being processed.", 409);
    }
    if (reservation.status === "ready") {
      return Response.json(
        toClientOrder(
          {
            ...reservation,
            orderId: reservation.orderId,
          },
          config.razorpayKeyId,
          normalizedOrder.contact,
        ),
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const orderId = randomUUID();
    let razorpayOrder;
    try {
      const providerResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(
            `${config.razorpayKeyId}:${config.razorpayKeySecret}`,
          ).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: quote.totals.totalPaise,
          currency: "INR",
          receipt: input.idempotencyKey,
          notes: { internal_order_id: orderId },
        }),
        signal: AbortSignal.timeout(15000),
      });
      const providerResult = await providerResponse.json();
      if (!providerResponse.ok || typeof providerResult.id !== "string") {
        throw new Error("Payment provider order creation failed.");
      }
      razorpayOrder = providerResult;
    } catch {
      await requestRef.update({
        status: "failed",
        failedAt: FieldValue.serverTimestamp(),
      });
      return jsonError("A payment order could not be created. Please try again.", 502);
    }

    const orderRef = db.collection("orders").doc(orderId);
    const batch = db.batch();
    batch.create(orderRef, {
      ...normalizedOrder,
      orderId,
      amountPaise: quote.totals.totalPaise,
      currency: "INR",
      status: "payment_pending",
      razorpayOrderId: razorpayOrder.id,
      paymentId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.update(requestRef, {
      status: "ready",
      orderId,
      razorpayOrderId: razorpayOrder.id,
      amountPaise: quote.totals.totalPaise,
      totals: quote.totals,
      shippingMethod: config.shippingMethod,
      readyAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();

    return Response.json(
      toClientOrder(
        {
          orderId,
          razorpayOrderId: razorpayOrder.id,
          amountPaise: quote.totals.totalPaise,
          totals: quote.totals,
          shippingMethod: config.shippingMethod,
        },
        config.razorpayKeyId,
        normalizedOrder.contact,
      ),
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Checkout services are not configured on the server.", 503);
    }
    return jsonError("Checkout could not be started. Please try again.", 500);
  }
}
