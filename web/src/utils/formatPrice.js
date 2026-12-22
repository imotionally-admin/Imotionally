const wholeRupeesFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const paiseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(paise) {
  if (!Number.isSafeInteger(paise)) {
    throw new TypeError("Price must be an integer amount in paise.");
  }
  return (paise % 100 === 0 ? wholeRupeesFormatter : paiseFormatter).format(
    paise / 100,
  );
}