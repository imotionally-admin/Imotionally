import { getFirebaseAdmin } from "@/lib/firebase/admin";

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(request, { params }) {
  const { orderId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
    return jsonError("The order could not be found.", 404);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return jsonError("Sign in to view this order.", 401);

  try {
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
    return Response.json(
      {
        orderId: order.orderId,
        status: order.status,
        createdAt: order.createdAt?.toDate?.().toISOString() ?? null,
        contact: order.contact,
        address: order.address,
        shippingMethod: order.shippingMethod,
        items: order.items,
        subtotalPaise: order.subtotalPaise,
        discountPaise: order.discountPaise,
        totals: order.totals,
        amountPaise: order.amountPaise,
        currency: order.currency,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Order services are not configured.", 503);
    }
    return jsonError("The order could not be loaded. Please try again.", 500);
  }
}
