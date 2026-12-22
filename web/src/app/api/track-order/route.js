import { z } from "zod";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

const requestSchema = z.object({
  orderId: z.uuid(),
  email: z.email().max(254),
});

const RATE_WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 10;
const MAX_TRACKED_ADDRESSES = 5000;
const attemptsByAddress = new Map();

function getAddressKey(request) {
  const directAddress = request.headers.get("x-real-ip");
  if (directAddress) return directAddress;
  const forwardedAddresses = request.headers.get("x-forwarded-for");
  if (!forwardedAddresses) return "unknown";
  return forwardedAddresses.split(",").at(-1).trim();
}

function isRateLimited(address) {
  const now = Date.now();
  for (const [key, record] of attemptsByAddress) {
    if (now - record.startedAt >= RATE_WINDOW_MS) attemptsByAddress.delete(key);
  }
  const record = attemptsByAddress.get(address);
  if (!record || now - record.startedAt >= RATE_WINDOW_MS) {
    if (attemptsByAddress.size >= MAX_TRACKED_ADDRESSES) {
      const oldestAddress = attemptsByAddress.keys().next().value;
      if (oldestAddress !== undefined) attemptsByAddress.delete(oldestAddress);
    }
    attemptsByAddress.set(address, { startedAt: now, count: 1 });
    return false;
  }
  record.count += 1;
  return record.count > MAX_ATTEMPTS;
}

function jsonError(message, status) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request) {
  if (isRateLimited(getAddressKey(request))) {
    return jsonError("Too many lookup attempts. Please wait a minute and try again.", 429);
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return jsonError("Request body is too large.", 413);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError("Enter a valid order number and email address.", 400);
  }

  try {
    const { db } = getFirebaseAdmin();
    const snapshot = await db.collection("orders").doc(parsed.data.orderId).get();
    if (
      !snapshot.exists ||
      snapshot.data().contact?.email?.toLowerCase() !== parsed.data.email.toLowerCase()
    ) {
      return jsonError("No matching order was found. Check the details and try again.", 404);
    }

    const order = snapshot.data();
    return Response.json(
      {
        orderId: order.orderId,
        status: order.status,
        createdAt: order.createdAt?.toDate?.().toISOString() ?? null,
        items: (order.items ?? []).map((item) => ({
          title: item.title,
          formatLabel: item.formatLabel,
          quantity: item.line?.quantity,
          totalPaise: item.totalPaise,
        })),
        subtotalPaise: order.subtotalPaise,
        discountPaise: order.discountPaise,
        amountPaise: order.amountPaise,
        totals: order.totals,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error?.code === "INTEGRATION_CONFIG_MISSING") {
      return jsonError("Order lookup services are not configured.", 503);
    }
    return jsonError("Order details could not be loaded. Please try again.", 500);
  }
}
