import { COMMERCE_CONFIG } from "@/lib/data/commerce";
import { formatPrice } from "@/utils/formatPrice";
import PersonalizeButton from "./PersonalizeButton";
import styles from "./ProductOptions.module.css";

const BUNDLE_DISCOUNT_PERCENT =
  COMMERCE_CONFIG.bundleDiscountBasisPoints / 100;

export default function ProductOptions({ slug, priceFrom }) {
  return (
    <div className={styles.options}>
      <p id="book-price" className={styles.formatPrompt}>
        <span>From</span>
        <strong>{formatPrice(priceFrom)}</strong>
        <span>Choose your format in the next step.</span>
      </p>
      <p className={styles.bundleHint}>
        Bundle savings are applied in your cart: {BUNDLE_DISCOUNT_PERCENT}% off
        each complete group of {COMMERCE_CONFIG.bundleSize} copies.
      </p>
      <PersonalizeButton slug={slug} />
    </div>
  );
}
