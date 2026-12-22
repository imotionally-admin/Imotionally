import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return jsonError("Sign in again before deleting your account.", 401);

  try {
    const { auth, db } = getFirebaseAdmin();
    let user;
    try {
      user = await auth.verifyIdToken(match[1], true);
    } catch {
      return jsonError("Your session has expired. Sign in again.", 401);
    }

    const authAge = Date.now() / 1000 - user.auth_time;
    if (!Number.isFinite(authAge) || authAge > 300) {
      return jsonError("For your security, confirm your sign-in and try again.", 401);
    }

    const orders = await db
      .collection("orders")
      .where("userId", "==", user.uid)
      .get();
    let batch = db.batch();
    let writes = 0;

    for (const snapshot of orders.docs) {
      const order = snapshot.data();
      if (order.status === "paid") {
        const anonymizedItems = (order.items ?? []).map((item) => {
          const line = { ...item.line };
          delete line.personalization;
          return { ...item, line };
        });
        batch.update(snapshot.ref, {
          userId: null,
          contact: FieldValue.delete(),
          address: FieldValue.delete(),
          items: anonymizedItems,
          accountDeletedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      } else {
        batch.delete(snapshot.ref);
      }
      writes += 1;
      if (writes === 450) {
        await batch.commit();
        batch = db.batch();
        writes = 0;
      }
    }
    if (writes > 0) await batch.commit();

    const requests = await db
      .collection("checkoutRequests")
      .where("userId", "==", user.uid)
      .get();
    batch = db.batch();
    writes = 0;
    for (const snapshot of requests.docs) {
      batch.delete(snapshot.ref);
      writes += 1;
      if (writes === 450) {
        await batch.commit();
        batch = db.batch();
        writes = 0;
      }
    }
    if (writes > 0) await batch.commit();

    await db.recursiveDelete(db.collection("users").doc(user.uid));
    await auth.deleteUser(user.uid);

    return Response.json(
      { deleted: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Account deletion services are not configured.", 503);
    }
    return jsonError(
      "Account deletion could not be completed. Associated records may already have been anonymized; contact support before retrying.",
      500,
    );
  }
}
