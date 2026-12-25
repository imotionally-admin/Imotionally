"use client";

import Image from "next/image";
import { useState } from "react";
import PageTextOverlay from "@/components/personalization/PageTextOverlay";
import Icon from "@/components/ui/Icon";
import {
  getPageArtworkPath,
  getPageTextLayout,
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
  quantity,
  dedication,
  sender,
  onEditStep,
  isGeneratingPdf,
  pdfError,
  onDownloadPdf,
}) {
  const [mobileReviewOpen, setMobileReviewOpen] = useState(false);
  const previewPageCount = Math.min(PREVIEW_PAGE_COUNT, book.storyPages.length);
  const previewCharacterNames = book.characters
    .slice(0, visibleCharacterCount)
    .map((item) => ({
      id: item.id,
      name: characterDetails[item.id].name,
    }));
  const previewPages = book.storyPages
    .slice(0, previewPageCount)
    .map((page) => ({
      page,
      textLayout: getPageTextLayout(book, page),
    }));
  const hasMorePages = previewPages.length < book.storyPages.length;

  return (
    <section className={stepStyles.panel} aria-labelledby="order-title">
      <div className={stepStyles.mobileReviewHeader}>
        <button
          type="button"
          className={stepStyles.mobileReviewToggle}
          aria-expanded={mobileReviewOpen}
          onClick={() => setMobileReviewOpen((open) => !open)}
        >
          <span>Review your selection</span>
          <span
            className={`${stepStyles.mobileReviewChevron} ${
              mobileReviewOpen ? stepStyles.mobileReviewChevronOpen : ""
            }`}
            aria-hidden="true"
          >
            <Icon name="chevron" size="sm" />
          </span>
        </button>
      </div>

      <div
        className={stepStyles.orderLayout}
        data-mobile-review-open={mobileReviewOpen}
      >
        <aside className={stepStyles.orderPreview} aria-label="Book preview">
          {pdfError ? (
            <p className={styles.errorText} role="alert">
              {pdfError}
            </p>
          ) : null}

          <h3 className={stepStyles.mobilePreviewHeading}>Book preview</h3>
          <div className={stepStyles.mobileCoverSpread}>
            <figure className={stepStyles.mobileCoverCard}>
              <div
                className={stepStyles.mobileCoverCanvas}
              >
                <Image
                  src={book.coverImage}
                  alt={`Back cover preview in ${selectedCoverColor.label}`}
                  fill
                  sizes="(max-width: 63.999em) 48vw, 32vw"
                  unoptimized
                />
              </div>
              <figcaption>Back cover</figcaption>
            </figure>
            <figure className={stepStyles.mobileCoverCard}>
              <div
                className={stepStyles.mobileCoverCanvas}
              >
                <Image
                  src={book.coverImage}
                  alt={`Front cover preview for ${coverCharacterName} in ${selectedCoverColor.label}`}
                  fill
                  sizes="(max-width: 63.999em) 48vw, 32vw"
                  unoptimized
                />
              </div>
              <figcaption>Front cover</figcaption>
            </figure>
          </div>

          <div
            className={stepStyles.orderPages}
            role="group"
            aria-label="Book preview pages"
          >
            {previewPages.map(({ page, textLayout }, pageIndex) => {
              const aspectRatio = `${textLayout.canvas.widthPt} / ${textLayout.canvas.heightPt}`;

              return (
                <article
                  className={stepStyles.orderPage}
                  key={page.id}
                  aria-label={`Preview page ${pageIndex + 1}`}
                >
                  <div className={stepStyles.pageArtwork} style={{ aspectRatio }}>
                    <Image
                      src={getPageArtworkPath(book, selection, page)}
                      alt={`Illustration for page ${pageIndex + 1} of ${book.title}`}
                      fill
                      sizes="(max-width: 63.999em) 100vw, 65vw"
                      unoptimized
                      priority={pageIndex === 0}
                    />
                    <PageTextOverlay
                      placements={textLayout.placements}
                      canvas={textLayout.canvas}
                      characters={previewCharacterNames}
                    />
                  </div>
                </article>
              );
            })}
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
                  sizes="(max-width: 63.999em) 100vw, 65vw"
                  unoptimized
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
        </aside>

        <div className={stepStyles.orderDetails}>
          <div className={stepStyles.orderDetailsHeader}>
            <h2 id="order-title">Everything look right?</h2>
            <p className={stepStyles.orderSubheading}>
              Check your details. Tap Edit to change anything.
            </p>
          </div>

          <section
            className={stepStyles.orderCard}
            aria-labelledby="order-character-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-character-title">Characters</h3>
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
                  const appearance = item.choices
                    .map(({ id, label, options }) => {
                      const option = options.find(
                        (choice) =>
                          choice.id === details.appearanceChoices[id],
                      );
                      return option ? `${option.label} ${label.toLowerCase()}` : "";
                    })
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <li key={item.id}>
                      <strong>{details.name || `Character ${index + 1}`}</strong>
                      {appearance ? <span> · {appearance}</span> : null}
                    </li>
                  );
                })}
            </ul>
          </section>

          <section
            className={stepStyles.orderCard}
            aria-labelledby="order-cover-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-cover-title">Cover</h3>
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
            <div className={stepStyles.orderCoverChips}>
              <span className={stepStyles.orderChip}>
                Name on cover: <strong>{coverCharacterName}</strong>
              </span>
              <span className={stepStyles.orderChip}>
                <span
                  className={stepStyles.orderColorSwatch}
                  style={{ backgroundColor: selectedCoverColor.color }}
                  aria-hidden="true"
                />
                <strong>{selectedCoverColor.label}</strong>
              </span>
              <span className={stepStyles.orderChip}>
                <strong>
                  {selectedBookFormat.label} · {formatPrice(selectedBookFormat.price)}
                </strong>
              </span>
              <span className={stepStyles.orderChip}>
                Copies: <strong>{quantity}</strong>
              </span>
            </div>
          </section>

          <section
            className={`${stepStyles.orderCard} ${stepStyles.orderMessageCard}`}
            aria-labelledby="order-message-title"
          >
            <div className={stepStyles.orderSectionHeading}>
              <h3 id="order-message-title">Dedication message</h3>
              <button
                type="button"
                className={stepStyles.editButton}
                aria-label="Edit message"
                onClick={() => onEditStep(1)}
              >
                <Icon name="pencil" size="sm" />
                <span>Edit</span>
              </button>
            </div>
            <p className={stepStyles.orderMessageText}>
              {dedication.trim()
                ? `${dedication.trim()}`
                : "No dedication message added."}
            </p>
            {sender.trim() ? (
              <p className={stepStyles.orderMessageText}>From {sender.trim()}</p>
            ) : null}
          </section>

          <div className={stepStyles.orderPdfActions}>
            <button
              type="button"
              className={`${styles.secondaryButton} ${stepStyles.orderPdfButton}`}
              disabled={isGeneratingPdf}
              onClick={onDownloadPdf}
            >
              <Icon name="printer" size="sm" />
              <span>{isGeneratingPdf ? "Creating PDF..." : "Create PDF"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}