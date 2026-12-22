"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { BOOK_FORMATS } from "@/lib/data/bookOptions";
import { formatPrice } from "@/utils/formatPrice";
import PersonalizeButton from "./PersonalizeButton";
import styles from "./ProductOptions.module.css";

const DEFAULT_FORMAT_ID = "soft-cover";

export default function ProductOptions({ slug }) {
  const [formatId, setFormatId] = useState(DEFAULT_FORMAT_ID);
  const [quantity, setQuantity] = useState(1);
  const selectedFormat =
    BOOK_FORMATS.find((format) => format.id === formatId) ?? BOOK_FORMATS[0];

  function changeQuantity(amount) {
    setQuantity((current) => {
      const next = current + amount;
      return Number.isSafeInteger(next) && next >= 1 ? next : current;
    });
  }

  return (
    <div className={styles.options}>
      <fieldset className={styles.formats}>
        <legend>Choose a format</legend>
        <div className={styles.formatList}>
          {BOOK_FORMATS.map((format) => (
            <label
              key={format.id}
              className={`${styles.format} ${
                formatId === format.id ? styles.formatSelected : ""
              }`}
            >
              <input
                type="radio"
                name="book-format"
                value={format.id}
                checked={formatId === format.id}
                onChange={() => setFormatId(format.id)}
              />
              <span className={styles.formatCopy}>
                <strong>{format.label}</strong>
                <span>{format.description}</span>
              </span>
              <strong className={styles.formatPrice}>
                {formatPrice(format.price)}
              </strong>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.purchaseDetails}>
        <p id="book-price" className={styles.selectedPrice} aria-live="polite">
          <span>{selectedFormat.label}</span>
          <strong>{formatPrice(selectedFormat.price)}</strong>
          <span>per copy</span>
        </p>
        <div className={styles.quantity}>
          <span id="quantity-label">Quantity</span>
          <div className={styles.stepper}>
            <button
              type="button"
              onClick={() => changeQuantity(-1)}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Icon name="minus" size="sm" />
            </button>
            <output aria-labelledby="quantity-label" aria-live="polite">
              {quantity}
            </output>
            <button
              type="button"
              onClick={() => changeQuantity(1)}
              disabled={quantity >= Number.MAX_SAFE_INTEGER}
              aria-label="Increase quantity"
            >
              <Icon name="plus" size="sm" />
            </button>
          </div>
        </div>
      </div>
      <PersonalizeButton slug={slug} formatId={formatId} quantity={quantity} />
    </div>
  );
}
