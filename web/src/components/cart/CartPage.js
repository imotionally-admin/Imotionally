"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/context/CartContext";
import { COMMERCE_CONFIG } from "@/lib/data/commerce";
import {
  calculateCartPricing,
  calculateLinePricing,
} from "@/lib/cart/pricing";
import { formatPrice } from "@/utils/formatPrice";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import styles from "./CartPage.module.css";

function editHref(line, step) {
  const query = new URLSearchParams({
    editLine: line.lineId,
    step,
  });
  return `/books/${line.slug}/personalize?${query.toString()}`;
}

export default function CartPage() {
  const cart = useCart();
  const [lastRemoved, setLastRemoved] = useState(null);
  const [confirmClearUnreadable, setConfirmClearUnreadable] = useState(false);
  const pricing = useMemo(
    () =>
      calculateCartPricing(cart.lines, (line) => {
        const format = cart.catalogInfo[line.slug]?.formats?.find(
          (item) => item.id === line.format,
        );
        return (
          cart.priceSnapshots[line.lineId] ??
          format?.price ??
          0
        );
      }),
    [cart.lines, cart.priceSnapshots, cart.catalogInfo],
  );
  const pricingReady = cart.priceStatus === "verified";
  const canCheckout =
    cart.lines.length > 0 &&
    pricingReady &&
    cart.priceChanges.length === 0 &&
    !cart.storageError;

  function changeQuantity(line, amount) {
    const quantity = line.quantity + amount;
    if (quantity < 1 || quantity > COMMERCE_CONFIG.maxQuantity) return;
    cart.updateLine(line.lineId, { quantity });
  }

  function removeLine(line) {
    const removed = cart.removeLine(line.lineId);
    if (removed) setLastRemoved(removed);
  }

  if (!cart.hydrated) {
    return (
      <div className={styles.loading} role="status">
        Loading your cart…
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <div className={styles.emptyState}>
          {cart.storageError ? (
            <p className={styles.alert} role="alert">
              {cart.storageError}
            </p>
          ) : null}
          <span className={styles.emptyIcon} aria-hidden="true">
            <Icon name="cart" size="lg" />
          </span>
          <h1>Your cart is empty</h1>
          <p>
            Choose a story and make it your own. Your books will be waiting here.
          </p>
          {cart.storageError && !cart.storageReady ? (
            <button
              type="button"
              className={styles.recoverStorage}
              onClick={() => setConfirmClearUnreadable(true)}
            >
              Clear unreadable saved cart
            </button>
          ) : null}
          <div className={styles.emptyActions}>
            <Button href="/books" arrow={false}>
              Back to Books
            </Button>
            <Button href="/" variant="secondary" arrow={false}>
              Continue Shopping
            </Button>
          </div>
        </div>
        <Modal
          open={confirmClearUnreadable}
          onClose={() => setConfirmClearUnreadable(false)}
          title="Clear unreadable saved cart?"
          footer={
            <>
              <button
                type="button"
                className={styles.modalButton}
                onClick={() => setConfirmClearUnreadable(false)}
              >
                Keep it
              </button>
              <button
                type="button"
                className={styles.modalButton}
                onClick={() => {
                  cart.discardUnreadableCart();
                  setConfirmClearUnreadable(false);
                }}
              >
                Clear saved cart
              </button>
            </>
          }
        >
          <p>
            The saved cart can’t be read by this version of the store. Clearing it
            will remove that unreadable browser data.
          </p>
        </Modal>
      </>
    );
  }

  return (
    <>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Almost yours</p>
          <h1>Your cart</h1>
          <p>
            {cart.itemCount} {cart.itemCount === 1 ? "copy" : "copies"} across{" "}
            {cart.lines.length} {cart.lines.length === 1 ? "story" : "stories"}
          </p>
        </div>
        <Link className={styles.backToReview} href={editHref(cart.lines[0], "review")}>
          Back to Review
        </Link>
      </header>

      {cart.storageError ? (
        <p className={styles.alert} role="alert">
          {cart.storageError}
        </p>
      ) : null}
      {cart.priceStatus === "error" ? (
        <div className={styles.alert} role="alert">
          <span>We couldn’t verify current prices and availability.</span>
          <button type="button" onClick={cart.refreshPricing}>
            Try again
          </button>
        </div>
      ) : null}
      {cart.priceStatus === "unavailable" ? (
        <p className={styles.alert} role="alert">
          {cart.lines.some((line) => {
            const current = cart.catalogInfo[line.slug];
            return current && (
              current.bookVersion !== line.bookVersion ||
              current.contentHash !== line.contentHash
            );
          })
            ? "A book has changed since it was added. Edit its personalization to continue."
            : "One or more books are no longer available. Remove them to continue."}
        </p>
      ) : null}
      {cart.priceChanges.length > 0 ? (
        <div className={styles.priceChange} role="alert">
          <div>
            <strong>Some prices have changed.</strong>
            {cart.priceChanges.map((change) => {
              const book = cart.lines.find((line) => line.lineId === change.lineId);
              const title = book
                ? cart.catalogInfo[book.slug]?.title ?? book.slug
                : "A book";
              return (
                <p key={change.lineId}>
                  {title}: {formatPrice(change.previousPrice)} →{" "}
                  {formatPrice(change.currentPrice)} per copy.
                </p>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.acceptPriceButton}
            onClick={() => cart.acknowledgePrices()}
          >
            Accept updated prices
          </button>
        </div>
      ) : null}
      {lastRemoved ? (
        <div className={styles.undoNotice} role="status" aria-live="polite">
          <span>Item removed from your cart.</span>
          <button
            type="button"
            onClick={() => {
              cart.restoreLine(lastRemoved);
              setLastRemoved(null);
            }}
          >
            Undo
          </button>
        </div>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.lines}>
          {cart.lines.map((line) => {
            const book = cart.catalogInfo[line.slug];
            const format = book?.formats?.find((item) => item.id === line.format);
            const unitPrice =
              cart.priceSnapshots[line.lineId] ?? format?.price ?? 0;
            const linePricing = calculateCartPricing([line], () => unitPrice)
              .lineItems[0];

            return (
              <article className={styles.lineCard} key={line.lineId}>
                <div className={styles.lineMedia}>
                  <Image
                    src={book?.coverImage ?? "/CoverBook.jpg"}
                    alt={`${book?.title ?? "Personalized book"} cover`}
                    fill
                    sizes="(max-width: 55.999em) 8rem, 11rem"
                    unoptimized
                  />
                </div>
                <div className={styles.lineContent}>
                  <div className={styles.lineTop}>
                    <div>
                      <h2>{book?.title ?? "Book details loading"}</h2>
                      <p className={styles.productMeta}>
                        {format?.label ?? line.format} · {book?.ageGroup ?? ""}
                      </p>
                    </div>
                    <strong className={styles.lineTotal}>
                      {formatPrice(linePricing.totalPaise)}
                    </strong>
                  </div>

                  <div className={styles.quantityRow}>
                    <span>Copies</span>
                    <div className={styles.quantityControls}>
                      <button
                        type="button"
                        aria-label={`Remove one copy of ${book?.title ?? "this book"}`}
                        disabled={line.quantity <= 1 || cart.priceStatus === "checking"}
                        onClick={() => changeQuantity(line, -1)}
                      >
                        <Icon name="minus" size="sm" />
                      </button>
                      <output aria-live="polite">{line.quantity}</output>
                      <button
                        type="button"
                        aria-label={`Add one copy of ${book?.title ?? "this book"}`}
                        disabled={
                          line.quantity >= COMMERCE_CONFIG.maxQuantity ||
                          cart.priceStatus === "checking"
                        }
                        onClick={() => changeQuantity(line, 1)}
                      >
                        <Icon name="plus" size="sm" />
                      </button>
                      <button
                        type="button"
                        className={styles.addBundle}
                        aria-label="Add 10 copies"
                        disabled={
                          line.quantity + COMMERCE_CONFIG.bundleSize >
                            COMMERCE_CONFIG.maxQuantity ||
                          cart.priceStatus === "checking"
                        }
                        onClick={() =>
                          changeQuantity(line, COMMERCE_CONFIG.bundleSize)
                        }
                      >
                        +10
                      </button>
                    </div>
                  </div>
                  {linePricing.discountPaise > 0 ? (
                    <p className={styles.bundleNote}>
                      {linePricing.bundleCount} bundle
                      {linePricing.bundleCount === 1 ? "" : "s"} of 10 save{" "}
                      {formatPrice(linePricing.discountPaise)}.
                    </p>
                  ) : null}
                  <div className={styles.lineActions}>
                    <Link href={editHref(line, "cover")}>Edit Format</Link>
                    <Link href={editHref(line, "cover")}>Edit Cover</Link>
                    <Link href={editHref(line, "character")}>
                      Edit Personalization
                    </Link>
                    <button type="button" onClick={() => removeLine(line)}>
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          <p className={styles.shippingNote}>
            Shipping and tax are determined at checkout.
          </p>
          <Button href="/books" variant="secondary" fullWidth arrow={false}>
            Continue Shopping
          </Button>
        </div>

        <aside className={styles.summary} aria-labelledby="summary-title">
          <h2 id="summary-title">Order summary</h2>
          <div className={styles.summaryRows}>
            {pricing.lineItems.map((item) => {
              const line = cart.lines.find((entry) => entry.lineId === item.lineId);
              const title = line
                ? cart.catalogInfo[line.slug]?.title ?? line.slug
                : "Book";
              const bundleUnits = item.discountedQuantity;
              const remainingUnits = item.quantity - bundleUnits;
              return (
                <div className={styles.summaryLine} key={item.lineId}>
                  <strong>{title}</strong>
                  {bundleUnits > 0 ? (
                    <p>
                      {bundleUnits} copies in {item.bundleCount} bundle
                      {item.bundleCount === 1 ? "" : "s"} ·{" "}
                      {formatPrice(
                        calculateLinePricing(
                          item.unitPricePaise,
                          bundleUnits,
                        ).totalPaise,
                      )}
                    </p>
                  ) : null}
                  {remainingUnits > 0 ? (
                    <p>
                      {remainingUnits} {remainingUnits === 1 ? "copy" : "copies"}{" "}
                      at full price ·{" "}
                      {formatPrice(item.unitPricePaise * remainingUnits)}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className={styles.summaryTotal}>
            <span>Books subtotal</span>
            <strong>{formatPrice(pricing.subtotalPaise)}</strong>
          </div>
          {pricing.discountPaise > 0 ? (
            <div className={styles.summaryDiscount}>
              <span>Bundle savings</span>
              <strong>−{formatPrice(pricing.discountPaise)}</strong>
            </div>
          ) : null}
          <div className={styles.summaryRow}>
            <span>Shipping &amp; tax</span>
            <span>At checkout</span>
          </div>
          <div className={styles.summaryGrandTotal}>
            <span>Book total</span>
            <strong>{formatPrice(pricing.totalPaise)}</strong>
          </div>
          <Button
            href={canCheckout ? "/checkout" : undefined}
            disabled={!canCheckout}
            fullWidth
            arrow={false}
          >
            {cart.priceStatus === "checking"
              ? "Checking prices…"
              : cart.priceStatus === "error"
                ? "Price check required"
                : cart.priceChanges.length > 0
                  ? "Review price changes"
                  : "Checkout"}
          </Button>
          <p className={styles.summaryFinePrint}>
            This total excludes shipping and tax. Current prices are verified
            before payment.
          </p>
        </aside>
      </div>
    </>
  );
}
