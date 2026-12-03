"use client";

import Image from "next/image";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import {
  getPageArtworkPath,
  getPageTextLayout,
  getTextFontScale,
  renderNameTokens,
  splitTextIntoBlocks,
} from "@/lib/personalization/render";
import { formatPrice } from "@/utils/formatPrice";
import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./ReviewStep.module.css";

const PREVIEW_PAGE_COUNT = 4;

export default function ReviewStep({
  book,
  coverTitle,
  selection,
  characterDetails,
  visibleCharacterCount,
  coverCharacterName,
  selectedCoverColor,
  selectedBookFormat,
  dedication,
  sender,
  quantityMode,
  setQuantityMode,
  quantity,
  setQuantity,
  artworkDimensionsByPage,
  setArtworkDimensionsByPage,
  onEditStep,
  isGeneratingPdf,
  pdfError,
  onDownloadPdf,
}) {
  const [activeMobilePanel, setActiveMobilePanel] = useState("details");
  const previewPageCount = Math.min(PREVIEW_PAGE_COUNT, book.storyPages.length);
  const previewCharacterNames = book.characters
    .slice(0, visibleCharacterCount)
    .map((item) => ({
      id: item.id,
      name: characterDetails[item.id].name,
    }));
  const previewPages = book.storyPages
    .slice(0, previewPageCount)
    .map((page) => {
      const textLayout = getPageTextLayout(page);
      const pageText = renderNameTokens(
        textLayout.script ?? page.text,
        previewCharacterNames,
      );

      return {
        page,
        textLayout,
        textBlocks: splitTextIntoBlocks(pageText, textLayout.placements.length),
      };
    });
  const hasMorePages = previewPages.length < book.storyPages.length;
  const minimumQuantity = quantityMode === "bulk" ? 10 : 1;
  const orderSubtotal = selectedBookFormat.price * quantity;
  const orderDiscount =
    quantityMode === "bulk" ? Math.round(orderSubtotal * 0.1) : 0;
  const orderTotal = orderSubtotal - orderDiscount;

  function selectQuantityMode(mode) {
    setQuantityMode(mode);
    setQuantity(mode === "bulk" ? 10 : 1);
  }

  function adjustQuantity(direction) {
    const increment = quantityMode === "bulk" ? 10 : 1;

    setQuantity((current) => {
      const next = current + direction * increment;
      return Number.isSafeInteger(next)
        ? Math.max(minimumQuantity, next)
        : current;
    });
  }

  function renderOrderPriceSummary() {
    return (
      <div className={stepStyles.orderPriceSummary} aria-live="polite">
        <div>
          <span>Subtotal</span>
          <strong>{formatPrice(orderSubtotal)}</strong>
        </div>
        <div className={stepStyles.orderTotal}>
          <span>Total</span>
          <strong>{formatPrice(orderTotal)}</strong>
        </div>
      </div>
    );
  }

  function renderAddToCartButton() {
    return (
      <button
        type="button"
        className={`${styles.primaryButton} ${stepStyles.orderCartButton}`}
        disabled
      >
        <Icon name="cart" size="sm" />
        <span>Add to cart</span>
      </button>
    );
  }

  return (
    <section
      className={`${styles.panel} ${stepStyles.panel}`}
      aria-labelledby="order-title"
    >
      <div
        className={stepStyles.orderViewTabs}
        role="group"
        aria-label="Review view"
      >
        <button
          type="button"
          className={
            activeMobilePanel === "details" ? stepStyles.orderViewTabActive : ""
          }
          aria-pressed={activeMobilePanel === "details"}
          onClick={() => setActiveMobilePanel("details")}
        >
          Order details
        </button>
        <button
          type="button"
          className={
            activeMobilePanel === "story" ? stepStyles.orderViewTabActive : ""
          }
          aria-pressed={activeMobilePanel === "story"}
          onClick={() => setActiveMobilePanel("story")}
        >
          Story preview
        </button>
      </div>

      <div
        className={stepStyles.orderColumns}
        data-active-view={activeMobilePanel}
      >
        <div className={stepStyles.orderDetailsColumn}>
          <div
            className={`${styles.panelHeading} ${stepStyles.orderPanelHeading}`}
          >
            <div>
              <p className={`${styles.eyebrow} ${stepStyles.orderEyebrow}`}>
                Step 4 of 4
              </p>
              <h2 id="order-title">{coverTitle}</h2>
              <p className={stepStyles.orderSubheading}>Preview &amp; order</p>
            </div>
          </div>
          <section
            className={stepStyles.orderSection}
            aria-labelledby="order-character-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-character-title">Character details</h3>
              <button
                type="button"
                className={stepStyles.editButton}
                aria-label="Edit character details"
                onClick={() => onEditStep(0)}
              >
                <Icon name="pencil" size="sm" />
                <span>Edit</span>
              </button>
            </div>
            <ul className={stepStyles.orderCharacterList}>
              {book.characters
                .slice(0, visibleCharacterCount)
                .map((item, index) => {
                  const details = characterDetails[item.id];
                  const skinTone = item.skinTones.find(
                    (option) => option.id === details.skinTone,
                  )?.label;
                  const hairColour = item.hairColours.find(
                    (option) => option.id === details.hairColour,
                  )?.label;
                  const hairStyle = item.hairStyles.find(
                    (option) => option.id === details.hairStyle,
                  )?.label;

                  return (
                    <li key={item.id}>
                      <strong>
                        Character {index + 1}: {details.name}
                      </strong>
                      <p>
                        {skinTone} skin · {hairColour} hair · {hairStyle} style
                      </p>
                    </li>
                  );
                })}
            </ul>
          </section>

          <section
            className={`${stepStyles.orderSection} ${stepStyles.orderCoverSection}`}
            aria-labelledby="order-cover-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-cover-title">Cover details</h3>
              <button
                type="button"
                className={stepStyles.editButton}
                aria-label="Edit cover details"
                onClick={() => onEditStep(1)}
              >
                <Icon name="pencil" size="sm" />
                <span>Edit</span>
              </button>
            </div>
            <p>
              Name on cover: <strong>{coverCharacterName}</strong>
            </p>
            <p>
              Colour:{" "}
              <strong>
                <span
                  className={stepStyles.orderColorSwatch}
                  style={{ backgroundColor: selectedCoverColor.color }}
                  aria-hidden="true"
                />
                {selectedCoverColor.label}
              </strong>
            </p>
            <p>
              Format: <strong>{selectedBookFormat.label}</strong>
            </p>
          </section>

          <section
            className={`${stepStyles.orderSection} ${stepStyles.orderMessageSection}`}
            aria-labelledby="order-message-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-message-title">Message</h3>
              <button
                type="button"
                className={stepStyles.editButton}
                aria-label="Edit message"
                onClick={() => onEditStep(2)}
              >
                <Icon name="pencil" size="sm" />
                <span>Edit</span>
              </button>
            </div>
            <p className={stepStyles.orderMessageText}>
              {dedication.trim() || "No message added."}
            </p>
            {sender.trim() ? <p>From: {sender.trim()}</p> : null}
          </section>

          <section
            className={stepStyles.quantitySection}
            aria-labelledby="quantity-title"
          >
            <h3 id="quantity-title">Quantity</h3>
            <fieldset className={stepStyles.quantityOptions}>
              <legend className={styles.visuallyHidden}>
                Choose a quantity option
              </legend>
              {[
                {
                  mode: "single",
                  baseQuantity: 1,
                  label: "1 copy",
                  step: 1,
                },
                {
                  mode: "bulk",
                  baseQuantity: 10,
                  label: "10 copies",
                  badge: "10% off",
                  step: 10,
                },
              ].map((option) => {
                const isSelected = quantityMode === option.mode;
                const optionQuantity = isSelected
                  ? quantity
                  : option.baseQuantity;
                const optionSubtotal =
                  selectedBookFormat.price * optionQuantity;
                const optionDiscount =
                  option.mode === "bulk" ? Math.round(optionSubtotal * 0.1) : 0;

                return (
                  <div
                    className={`${stepStyles.quantityOption} ${
                      isSelected ? stepStyles.quantityOptionSelected : ""
                    }`}
                    key={option.mode}
                    onClick={() => {
                      if (!isSelected) {
                        selectQuantityMode(option.mode);
                      }
                    }}
                  >
                    <label className={stepStyles.quantityModeLabel}>
                      <input
                        type="radio"
                        name="quantity-mode"
                        value={option.mode}
                        checked={isSelected}
                        onChange={() => selectQuantityMode(option.mode)}
                      />
                      <span className={stepStyles.quantityTitle}>
                        <strong>{option.label}</strong>
                        {option.badge ? <small>{option.badge}</small> : null}
                      </span>
                    </label>
                    <div
                      className={stepStyles.quantityStepper}
                      role="group"
                      aria-label={`${option.label} quantity`}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`Decrease quantity by ${option.step}`}
                        disabled={
                          !isSelected || optionQuantity <= option.baseQuantity
                        }
                        onClick={() => adjustQuantity(-1)}
                      >
                        −
                      </button>
                      <output aria-live={isSelected ? "polite" : undefined}>
                        {optionQuantity}
                      </output>
                      <button
                        type="button"
                        aria-label={`Increase quantity by ${option.step}`}
                        disabled={!isSelected}
                        onClick={() => adjustQuantity(1)}
                      >
                        +
                      </button>
                    </div>
                    <strong className={stepStyles.quantityOptionPrice}>
                      {formatPrice(optionSubtotal - optionDiscount)}
                    </strong>
                  </div>
                );
              })}
            </fieldset>
          </section>
          <div className={stepStyles.mobileOrderSummary}>
            {renderOrderPriceSummary()}
            {renderAddToCartButton()}
          </div>
        </div>
        <div className={stepStyles.orderBookColumn}>
          <div className={stepStyles.orderSummaryBar}>
            {renderOrderPriceSummary()}
            <div className={stepStyles.orderActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={onDownloadPdf}
                disabled={isGeneratingPdf}
              >
                {isGeneratingPdf ? "Preparing PDF…" : "Download PDF"}
              </button>
              {renderAddToCartButton()}
            </div>
          </div>
          {pdfError ? (
            <p className={styles.errorText} role="alert">
              {pdfError}
            </p>
          ) : null}
          <section
            className={stepStyles.orderReader}
            aria-labelledby="story-preview-title"
          >
            <div className={stepStyles.orderReaderHeading}>
              <h3 id="story-preview-title">Story preview</h3>
            </div>
            <div
              className={stepStyles.orderPages}
              role="group"
              aria-label="Book preview pages"
            >
              {previewPages.map(
                ({ page, textLayout, textBlocks }, pageIndex) => {
                  const pageDimensions = artworkDimensionsByPage[page.id];
                  const aspectRatio = pageDimensions
                    ? `${pageDimensions.width} / ${pageDimensions.height}`
                    : `${textLayout.canvas.widthPx} / ${textLayout.canvas.heightPx}`;

                  return (
                    <article
                      className={stepStyles.orderPage}
                      key={page.id}
                      aria-label={`Preview page ${pageIndex + 1}`}
                    >
                      <div
                        className={stepStyles.pageArtwork}
                        style={{ aspectRatio }}
                      >
                        <Image
                          src={getPageArtworkPath(book, selection, page)}
                          alt={`Illustration for page ${pageIndex + 1} of ${book.title}`}
                          fill
                          sizes="(max-width: 48em) 100vw, 45vw"
                          priority={pageIndex === 0}
                          onLoad={(event) => {
                            setArtworkDimensionsByPage((current) => ({
                              ...current,
                              [page.id]: {
                                width: event.currentTarget.naturalWidth,
                                height: event.currentTarget.naturalHeight,
                              },
                            }));
                          }}
                        />
                        <div className={stepStyles.pageText}>
                          {pageDimensions &&
                            textLayout.placements.map((placement, index) => {
                              const box = placement.boxPx
                                ? {
                                    x:
                                      (placement.boxPx.x /
                                        textLayout.canvas.widthPx) *
                                      100,
                                    y:
                                      (placement.boxPx.y /
                                        textLayout.canvas.heightPx) *
                                      100,
                                    w:
                                      (placement.boxPx.w /
                                        textLayout.canvas.widthPx) *
                                      100,
                                    h:
                                      (placement.boxPx.h /
                                        textLayout.canvas.heightPx) *
                                      100,
                                  }
                                : placement.boxPct;
                              const sourceBox = placement.boxPx ?? {
                                w: (box.w / 100) * textLayout.canvas.widthPx,
                                h: (box.h / 100) * textLayout.canvas.heightPx,
                              };

                              return (
                                <p
                                  key={placement.id}
                                  style={{
                                    left: `${box.x}%`,
                                    top: `${box.y}%`,
                                    width: `${box.w}%`,
                                    height: `${box.h}%`,
                                    color: textLayout.defaults.color,
                                    fontFamily: `"${textLayout.defaults.fontFamily}", serif`,
                                    fontSize: `${
                                      ((textLayout.defaults.sizePt * 100) /
                                        720) *
                                      getTextFontScale(
                                        textBlocks[index],
                                        sourceBox,
                                        textLayout.defaults,
                                        textLayout.canvas,
                                      )
                                    }cqw`,
                                    textAlign: textLayout.defaults.align,
                                  }}
                                >
                                  {textBlocks[index]}
                                </p>
                              );
                            })}
                        </div>
                      </div>
                    </article>
                  );
                },
              )}
              {hasMorePages ? (
                <div className={stepStyles.lockedPreview}>
                  <Image
                    src={getPageArtworkPath(
                      book,
                      selection,
                      book.storyPages[previewPageCount],
                    )}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 48em) 100vw, 55vw"
                    className={stepStyles.lockedArtwork}
                  />
                  <div className={stepStyles.lockedMessage}>
                    <h3>The rest of the story is waiting</h3>
                    <p>
                      The personalized PDF includes all {book.storyPages.length}{" "}
                      illustrated pages.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
