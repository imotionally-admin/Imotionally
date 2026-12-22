import "server-only";

function readInteger(env, key, required, missing) {
  const value = env[key];
  if (value === undefined || value === "") {
    if (required) missing.push(key);
    return null;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${key} must be a non-negative integer.`);
  }
  return parsed;
}

export function getCheckoutConfig(env = process.env) {
  const missing = [];
  const shippingFlatPaise = readInteger(
    env,
    "SHIPPING_FLAT_PAISE",
    true,
    missing,
  );
  const freeShippingThresholdPaise = readInteger(
    env,
    "SHIPPING_FREE_THRESHOLD_PAISE",
    false,
    missing,
  );
  const gstRateBasisPoints = readInteger(env, "GST_RATE_BPS", true, missing);
  const gstMode = env.GST_MODE;
  if (gstMode !== "inclusive" && gstMode !== "exclusive") {
    missing.push("GST_MODE (inclusive or exclusive)");
  }
  const gstTaxShippingValue = env.GST_TAX_SHIPPING;
  if (gstTaxShippingValue !== "true" && gstTaxShippingValue !== "false") {
    missing.push("GST_TAX_SHIPPING (true or false)");
  }
  if (!env.SHIPPING_METHOD_LABEL) missing.push("SHIPPING_METHOD_LABEL");

  [
    "NEXT_PUBLIC_FIREBASE_API_KEY",
    "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_FIREBASE_APP_ID",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "FIREBASE_ADMIN_PROJECT_ID",
    "FIREBASE_ADMIN_CLIENT_EMAIL",
    "FIREBASE_ADMIN_PRIVATE_KEY",
  ].forEach((key) => {
    if (!env[key]) missing.push(key);
  });

  return {
    configured: missing.length === 0,
    missing,
    shippingMethod: {
      id: "standard",
      label: env.SHIPPING_METHOD_LABEL || "",
    },
    shippingFlatPaise,
    freeShippingThresholdPaise,
    gstRateBasisPoints,
    gstMode,
    gstTaxShipping: gstTaxShippingValue === "true",
    razorpayKeyId: env.RAZORPAY_KEY_ID,
    razorpayKeySecret: env.RAZORPAY_KEY_SECRET,
  };
}
