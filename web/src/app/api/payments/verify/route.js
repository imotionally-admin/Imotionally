import { createHmac, timingSafeEqual } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { getCheckoutConfig } from "@/lib/checkout/config";

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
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

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (
    !payload ||
    typeof payload.orderId !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(payload.orderId) ||
    typeof payload.razorpay_order_id !== "string" ||
    typeof payload.razorpay_payment_id !== "string" ||
    typeof payload.razorpay_signature !== "string" ||
    !/^[0-9a-f]{64}$/i.test(payload.razorpay_signature)
  ) {
    return jsonError("Payment verification details are invalid.", 400);
  }

  try {
    const config = getCheckoutConfig();
    if (!config.configured) {
      return jsonError("Payment verification is not configured.", 503);
    }

    const { auth, db } = getFirebaseAdmin();
    const user = await getVerifiedUser(request, auth);
    if (!user) return jsonError("Sign in to verify this payment.", 401);

    const orderRef = db.collection("orders").doc(payload.orderId);
    const orderSnapshot = await orderRef.get();
    if (!orderSnapshot.exists || orderSnapshot.data().userId !== user.uid) {
      return jsonError("The order could not be found.", 404);
    }
    const order = orderSnapshot.data();
    if (order.razorpayOrderId !== payload.razorpay_order_id) {
      return jsonError("The payment does not match this order.", 400);
    }

    const expectedSignature = createHmac(
      "sha256",
      config.razorpayKeySecret,
    )
      .update(`${payload.razorpay_order_id}|${payload.razorpay_payment_id}`)
      .digest();
    const providedSignature = Buffer.from(payload.razorpay_signature, "hex");
    if (
      expectedSignature.length !== providedSignature.length ||
      !timingSafeEqual(expectedSignature, providedSignature)
    ) {
      return jsonError("The payment signature could not be verified.", 400);
    }

    const authorization = `Basic ${Buffer.from(
      `${config.razorpayKeyId}:${config.razorpayKeySecret}`,
    ).toString("base64")}`;
    const paymentResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(payload.razorpay_payment_id)}`,
      { headers: { Authorization: authorization }, signal: AbortSignal.timeout(15000) },
    );
    let payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== order.razorpayOrderId) {
      return jsonError("The payment provider could not verify this payment.", 502);
    }
    if (
      payment.amount !== order.amountPaise ||
      payment.currency !== order.currency
    ) {
      return jsonError("The payment amount does not match the order.", 400);
    }

    if (payment.status === "authorized") {
      const captureResponse = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(payload.razorpay_payment_id)}/capture`,
        {
          method: "POST",
          headers: {
            Authorization: authorization,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: order.amountPaise,
            currency: order.currency,
          }),
          signal: AbortSignal.timeout(15000),
        },
      );
      payment = await captureResponse.json();
      if (!captureResponse.ok || payment.status !== "captured") {
        return jsonError("The payment could not be captured. You can retry it.", 402);
      }
    }

    if (payment.status !== "captured") {
      return jsonError("The payment is not complete. You can retry it.", 402);
    }

    const paidAt = FieldValue.serverTimestamp();
    const batch = db.batch();
    batch.update(orderRef, {
      status: "paid",
      paymentId: payment.id,
      paidAt,
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(
      db.collection("users").doc(user.uid).collection("orders").doc(order.orderId),
      {
        orderId: order.orderId,
        status: "paid",
        amountPaise: order.amountPaise,
        currency: order.currency,
        createdAt: order.createdAt,
        paidAt,
      },
      { merge: true },
    );
    await batch.commit();

    return Response.json(
      { orderId: order.orderId, status: "paid" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Payment verification services are not configured.", 503);
    }
    return jsonError("Payment verification could not be completed.", 500);
  }
}
