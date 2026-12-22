import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

export async function POST(request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return Response.json(
      { error: "Webhook processing is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const eventId = request.headers.get("x-razorpay-event-id") ?? "";
  const rawBody = await request.text();
  if (!eventId || eventId.length > 200 || !/^[0-9a-f]{64}$/i.test(signature)) {
    return Response.json({ error: "Webhook headers are invalid." }, { status: 400 });
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(rawBody)
    .digest();
  const providedSignature = Buffer.from(signature, "hex");
  if (
    expectedSignature.length !== providedSignature.length ||
    !timingSafeEqual(expectedSignature, providedSignature)
  ) {
    return Response.json({ error: "Webhook signature is invalid." }, { status: 401 });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Webhook body is invalid." }, { status: 400 });
  }
  const eventType = event?.event;
  const payment = event?.payload?.payment?.entity;
  const orderEntity = event?.payload?.order?.entity;
  const razorpayOrderId = payment?.order_id ?? orderEntity?.id;
  if (
    !["payment.captured", "payment.failed", "order.paid"].includes(eventType) ||
    typeof razorpayOrderId !== "string"
  ) {
    return Response.json({ received: true });
  }

  try {
    const { db } = getFirebaseAdmin();
    const match = await db
      .collection("orders")
      .where("razorpayOrderId", "==", razorpayOrderId)
      .limit(1)
      .get();
    if (match.empty) {
      return Response.json({ error: "The order could not be found." }, { status: 404 });
    }

    const orderRef = match.docs[0].ref;
    const eventKey = createHash("sha256").update(eventId).digest("hex");
    const eventRef = db.collection("webhookEvents").doc(eventKey);
    await db.runTransaction(async (transaction) => {
      const existingEvent = await transaction.get(eventRef);
      if (existingEvent.exists) return;
      const orderSnapshot = await transaction.get(orderRef);
      if (!orderSnapshot.exists) return;

      const order = orderSnapshot.data();
      const paid = eventType === "payment.captured" || eventType === "order.paid";
      if (!order.userId) {
        transaction.create(eventRef, {
          eventIdHash: eventKey,
          eventType,
          processedAt: FieldValue.serverTimestamp(),
        });
        return;
      }
      if (order.status === "paid" && !paid) {
        transaction.create(eventRef, {
          eventIdHash: eventKey,
          eventType,
          processedAt: FieldValue.serverTimestamp(),
        });
        return;
      }
      const status = paid ? "paid" : "payment_failed";
      transaction.create(eventRef, {
        eventIdHash: eventKey,
        eventType,
        processedAt: FieldValue.serverTimestamp(),
      });
      transaction.update(orderRef, {
        status,
        paymentId: payment?.id ?? order.paymentId ?? null,
        ...(paid ? { paidAt: FieldValue.serverTimestamp() } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.set(
        db
          .collection("users")
          .doc(order.userId)
          .collection("orders")
          .doc(order.orderId),
        {
          orderId: order.orderId,
          status,
          amountPaise: order.amountPaise,
          currency: order.currency,
          createdAt: order.createdAt,
          ...(paid ? { paidAt: FieldValue.serverTimestamp() } : {}),
        },
        { merge: true },
      );
    });

    return Response.json({ received: true });
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return Response.json(
        { error: "Webhook processing is not configured." },
        { status: 503 },
      );
    }
    return Response.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
