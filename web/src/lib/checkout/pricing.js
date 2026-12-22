function calculateTax(amountPaise, rateBasisPoints, mode) {
  if (rateBasisPoints === 0 || amountPaise === 0) {
    return { taxPaise: 0, payablePaise: amountPaise };
  }
  if (mode === "inclusive") {
    const taxPaise = Math.floor(
      (amountPaise * rateBasisPoints) / (10000 + rateBasisPoints),
    );
    return { taxPaise, payablePaise: amountPaise };
  }

  const taxPaise = Math.floor((amountPaise * rateBasisPoints) / 10000);
  return { taxPaise, payablePaise: amountPaise + taxPaise };
}

export function calculateCheckoutTotals(bookTotalPaise, config) {
  if (!Number.isSafeInteger(bookTotalPaise) || bookTotalPaise < 0) {
    throw new RangeError("Book total must be a non-negative integer in paise.");
  }
  if (
    !Number.isSafeInteger(config.gstRateBasisPoints) ||
    config.gstRateBasisPoints < 0 ||
    config.gstRateBasisPoints > 10000
  ) {
    throw new RangeError("GST rate must be configured in basis points.");
  }
  if (config.gstMode !== "inclusive" && config.gstMode !== "exclusive") {
    throw new RangeError("GST mode must be inclusive or exclusive.");
  }
  if (!Number.isSafeInteger(config.shippingFlatPaise) || config.shippingFlatPaise < 0) {
    throw new RangeError("Shipping must be a non-negative integer in paise.");
  }

  const shippingPaise =
    Number.isSafeInteger(config.freeShippingThresholdPaise) &&
    config.freeShippingThresholdPaise >= 0 &&
    bookTotalPaise >= config.freeShippingThresholdPaise
      ? 0
      : config.shippingFlatPaise;
  const bookTax = calculateTax(
    bookTotalPaise,
    config.gstRateBasisPoints,
    config.gstMode,
  );
  const shippingTax = config.gstTaxShipping
    ? calculateTax(
        shippingPaise,
        config.gstRateBasisPoints,
        config.gstMode,
      )
    : { taxPaise: 0, payablePaise: shippingPaise };
  const taxPaise = bookTax.taxPaise + shippingTax.taxPaise;
  const totalPaise = bookTax.payablePaise + shippingTax.payablePaise;

  if (!Number.isSafeInteger(totalPaise)) {
    throw new RangeError("Checkout total exceeds the supported amount.");
  }

  return {
    bookTotalPaise,
    shippingPaise,
    taxPaise,
    totalPaise,
  };
}
