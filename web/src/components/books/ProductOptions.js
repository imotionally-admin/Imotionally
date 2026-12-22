import { BOOK_FORMATS } from "@/lib/data/bookOptions";
import { COMMERCE_CONFIG } from "@/lib/data/commerce";
import { formatPrice } from "@/utils/formatPrice";
import PersonalizeButton from "./PersonalizeButton";
import styles from "./ProductOptions.module.css";

const STARTING_PRICE = Math.min(...BOOK_FORMATS.map((format) => format.price));
const BUNDLE_DISCOUNT_PERCENT =
  COMMERCE_CONFIG.bundleDiscountBasisPoints / 100;

export default function ProductOptions({ slug }) {
  return (
    <div className={styles.options}>
      <p id="book-price" className={styles.formatPrompt}>
        <span>From</span>
        <strong>{formatPrice(STARTING_PRICE)}</strong>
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
