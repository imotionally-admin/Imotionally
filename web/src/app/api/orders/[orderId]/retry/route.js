import { getFirebaseAdmin } from "@/lib/firebase/admin";
import { getCheckoutConfig } from "@/lib/checkout/config";

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request, { params }) {
  const { orderId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
    return jsonError("The order could not be found.", 404);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return jsonError("Sign in to retry this payment.", 401);

  try {
    const config = getCheckoutConfig();
    if (!config.configured) {
      return jsonError("Payment retry is not configured.", 503);
    }

    const { auth, db } = getFirebaseAdmin();
    let user;
    try {
      user = await auth.verifyIdToken(match[1], true);
    } catch {
      return jsonError("Your session has expired. Sign in again.", 401);
    }

    const snapshot = await db.collection("orders").doc(orderId).get();
    if (!snapshot.exists || snapshot.data().userId !== user.uid) {
      return jsonError("The order could not be found.", 404);
    }

    const order = snapshot.data();
    if (!["payment_failed", "payment_pending"].includes(order.status)) {
      return jsonError("This order is not awaiting payment.", 409);
    }

    return Response.json(
      {
        orderId,
        razorpayOrderId: order.razorpayOrderId,
        keyId: config.razorpayKeyId,
        amountPaise: order.amountPaise,
        currency: order.currency,
        contact: order.contact,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Payment retry services are not configured.", 503);
    }
    return jsonError("Payment retry could not be started.", 500);
  }
}
