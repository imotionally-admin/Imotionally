import { connection } from "next/server";
import { getCheckoutConfig } from "@/lib/checkout/config";

export async function GET() {
  await connection();
  try {
    const config = getCheckoutConfig();
    return Response.json(
      {
        configured: config.configured,
        missing: config.missing,
        shippingMethod: config.shippingMethod,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      {
        configured: false,
        missing: [],
        error: "Checkout configuration is invalid.",
      },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
