import { COMMERCE_CONFIG } from "../data/commerce";

export function calculateLinePricing(
  unitPricePaise,
  quantity,
  config = COMMERCE_CONFIG,
) {
  if (!Number.isSafeInteger(unitPricePaise) || unitPricePaise < 0) {
    throw new RangeError("Unit price must be a non-negative integer in paise.");
  }
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > config.maxQuantity
  ) {
    throw new RangeError(
      `Quantity must be an integer between 1 and ${config.maxQuantity}.`,
    );
  }

  const bundleCount = Math.floor(quantity / config.bundleSize);
  const discountedQuantity = bundleCount * config.bundleSize;
  const subtotalPaise = unitPricePaise * quantity;
  const discountBasis = unitPricePaise * discountedQuantity;
  const discountPaise = Math.floor(
    (discountBasis * config.bundleDiscountBasisPoints) / 10000,
  );

  return {
    unitPricePaise,
    quantity,
    bundleCount,
    discountedQuantity,
    subtotalPaise,
    discountPaise,
    totalPaise: subtotalPaise - discountPaise,
  };
}

export function calculateCartPricing(lines, getUnitPrice) {
  const lineItems = lines.map((line) => ({
    lineId: line.lineId,
    ...calculateLinePricing(getUnitPrice(line), line.quantity),
  }));
  const subtotalPaise = lineItems.reduce(
    (total, line) => total + line.subtotalPaise,
    0,
  );
  const discountPaise = lineItems.reduce(
    (total, line) => total + line.discountPaise,
    0,
  );

  return {
    lineItems,
    subtotalPaise,
    discountPaise,
    totalPaise: subtotalPaise - discountPaise,
  };
}
