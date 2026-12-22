"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import { COVER_COLORS, BOOK_FORMATS } from "@/lib/data/bookOptions";
import { formatPrice } from "@/utils/formatPrice";
import stepStyles from "./CoverStep.module.css";

const DEDICATION_INFO = {
  id: "dedication-message",
  description:
    "This note appears on the book's dedication page. Add a personal message for the recipient, up to 300 characters.",
};

export default function CoverStep({
  coverColorId,
  setCoverColorId,
  bookFormatId,
  setBookFormatId,
  availableCoverCharacters,
  characterDetails,
  coverCharacterId,
  setCoverCharacterId,
  coverTitle,
  name,
  dedication,
  setDedication,
  sender,
  setSender,
  showDedicationError,
  setShowDedicationError,
}) {
  const [infoTooltip, setInfoTooltip] = useState(null);
  const [zoomedCover, setZoomedCover] = useState(null);

  const coverColors = COVER_COLORS;
  const bookFormats = BOOK_FORMATS;
  const selectedCoverColor =
    coverColors.find((option) => option.id === coverColorId) ?? coverColors[0];
  const coverCharacterName =
    characterDetails[coverCharacterId]?.name.trim() || "Your character";

  useEffect(() => {
    if (!infoTooltip) return undefined;

    function closeTooltip() {
      setInfoTooltip(null);
    }

    window.addEventListener("pointerdown", closeTooltip);
    window.addEventListener("scroll", closeTooltip, true);
    return () => {
      window.removeEventListener("pointerdown", closeTooltip);
      window.removeEventListener("scroll", closeTooltip, true);
    };
  }, [infoTooltip]);

  function openTooltipFromElement(option, element) {
    const rect = element.getBoundingClientRect();
    const tooltipWidth = Math.min(224, window.innerWidth - 32);
    const x = Math.max(
      16,
      Math.min(rect.right - tooltipWidth, window.innerWidth - tooltipWidth - 16),
    );
    const y = Math.min(rect.bottom + 8, window.innerHeight - 96);

    setInfoTooltip({ id: option.id, text: option.description, x, y });
  }

  return (
    <section
      className={stepStyles.panel}
      aria-labelledby="cover-title"
    >
      <div className={stepStyles.coverPanelHeading}>
        <div>
          <h2 id="cover-title">
            Select cover options &amp; a dedication message for the recipient
          </h2>
        </div>
      </div>

      <div className={stepStyles.coverLayout}>
        <aside
          className={stepStyles.coverPreview}
          aria-label="Book previews"
        >
          <figure
            className={`${stepStyles.coverPreviewItem} ${stepStyles.coverPreviewBack}`}
          >
            <div
              className={stepStyles.coverPreviewCanvas}
            >
              <Image
                src="/CoverBook.jpg"
                alt={`Back cover preview in ${selectedCoverColor.label}`}
                fill
                sizes="(max-width: 63.999em) 48vw, 45vw"
              />
              <button
                type="button"
                className={stepStyles.coverZoomButton}
                aria-label="Enlarge back cover preview"
                onClick={() => setZoomedCover("back")}
              >
                <Icon name="search" size="sm" />
              </button>
            </div>
            <figcaption>Back</figcaption>
          </figure>
          <figure className={stepStyles.coverPreviewItem}>
            <div
              className={stepStyles.coverPreviewCanvas}
            >
              <Image
                src="/CoverBook.jpg"
                alt={`Front cover preview for ${coverCharacterName} in ${selectedCoverColor.label}`}
                fill
                sizes="(max-width: 63.999em) 48vw, 45vw"
              />
              <span
                className={stepStyles.coverNamePreview}
                style={{ borderColor: selectedCoverColor.color }}
                aria-label={`Cover title preview: ${coverTitle}`}
              >
                {coverTitle}
              </span>
              <button
                type="button"
                className={stepStyles.coverZoomButton}
                aria-label="Enlarge front cover preview"
                onClick={() => setZoomedCover("front")}
              >
                <Icon name="search" size="sm" />
              </button>
            </div>
            <figcaption>Front</figcaption>
          </figure>
        </aside>

        <div className={stepStyles.coverControls}>
          <fieldset className={stepStyles.coverOptionGroup}>
            <legend>Character name on cover</legend>
            <div className={stepStyles.coverCharacterOptions}>
              {availableCoverCharacters.map((item, index) => {
                const itemName =
                  characterDetails[item.id].name.trim() ||
                  `Character ${index + 1}`;

                return (
                  <label
                    key={item.id}
                    className={`${stepStyles.coverCharacterOption} ${
                      coverCharacterId === item.id
                        ? stepStyles.coverOptionSelected
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="cover-character"
                      value={item.id}
                      checked={coverCharacterId === item.id}
                      onChange={() => setCoverCharacterId(item.id)}
                    />
                    <span>{itemName}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className={stepStyles.coverOptionGroup}>
            <legend>Cover colour</legend>
            <div className={stepStyles.coverColorOptions}>
              {coverColors.map((option) => (
                <label
                  key={option.id}
                  className={`${stepStyles.coverColorOption} ${
                    coverColorId === option.id
                      ? stepStyles.coverOptionSelected
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="cover-color"
                    value={option.id}
                    aria-label={`${option.label} cover colour`}
                    checked={coverColorId === option.id}
                    onChange={() => setCoverColorId(option.id)}
                  />
                  <span
                    className={stepStyles.coverColorSwatch}
                    style={{ backgroundColor: option.color }}
                    aria-hidden="true"
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={stepStyles.coverOptionGroup}>
            <legend>Book format</legend>
            <div className={stepStyles.bookFormatOptions}>
              {bookFormats.map((option) => (
                <div
                  key={option.id}
                  className={`${stepStyles.bookFormatOption} ${
                    bookFormatId === option.id
                      ? stepStyles.coverOptionSelected
                      : ""
                  }`}
                >
                  <label className={stepStyles.bookFormatLabel}>
                    <input
                      type="radio"
                      name="book-format"
                      value={option.id}
                      checked={bookFormatId === option.id}
                      onChange={() => setBookFormatId(option.id)}
                    />
                    <span className={stepStyles.bookFormatDetails}>
                      <span>{option.label}</span>
                      <strong>{formatPrice(option.price)}</strong>
                    </span>
                  </label>
                  <button
                    type="button"
                    className={stepStyles.bookFormatInfoButton}
                    aria-label={`More info about ${option.label}`}
                    aria-expanded={infoTooltip?.id === option.id}
                    aria-describedby={
                      infoTooltip?.id === option.id
                        ? "cover-info-tooltip"
                        : undefined
                    }
                    onPointerDown={(event) => event.stopPropagation()}
                    onMouseEnter={(event) =>
                      openTooltipFromElement(option, event.currentTarget)
                    }
                    onMouseLeave={() => setInfoTooltip(null)}
                    onFocus={(event) =>
                      openTooltipFromElement(option, event.currentTarget)
                    }
                    onBlur={() => setInfoTooltip(null)}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      openTooltipFromElement(option, event.currentTarget);
                    }}
                  >
                    <Icon name="info" size="sm" />
                  </button>
                </div>
              ))}
            </div>
          </fieldset>

          <div className={stepStyles.coverMessageSection}>
            <div className={stepStyles.messageFields}>
              <div className={stepStyles.senderField}>
                <label htmlFor="dedication-sender">From (optional)</label>
                <input
                  id="dedication-sender"
                  value={sender}
                  onChange={(event) => setSender(event.target.value)}
                  maxLength={60}
                  autoComplete="name"
                />
              </div>
              <div className={stepStyles.messageTextareaGroup}>
                <div className={stepStyles.messageHeadingRow}>
                  <label
                    className={stepStyles.messageFloatingLabel}
                    htmlFor="dedication"
                  >
                    Your message
                  </label>
                  <button
                    type="button"
                    className={stepStyles.messageInfoButton}
                    aria-label="More info about your message"
                    aria-expanded={infoTooltip?.id === DEDICATION_INFO.id}
                    aria-describedby={
                      infoTooltip?.id === DEDICATION_INFO.id
                        ? "cover-info-tooltip"
                        : undefined
                    }
                    onPointerDown={(event) => event.stopPropagation()}
                    onMouseEnter={(event) =>
                      openTooltipFromElement(DEDICATION_INFO, event.currentTarget)
                    }
                    onMouseLeave={() => setInfoTooltip(null)}
                    onFocus={(event) =>
                      openTooltipFromElement(DEDICATION_INFO, event.currentTarget)
                    }
                    onBlur={() => setInfoTooltip(null)}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      openTooltipFromElement(
                        DEDICATION_INFO,
                        event.currentTarget,
                      );
                    }}
                  >
                    <Icon name="info" size="sm" />
                  </button>
                </div>
                <textarea
                  id="dedication"
                  className={`${stepStyles.messageTextarea} ${
                    showDedicationError ? stepStyles.messageTextareaError : ""
                  }`}
                  value={dedication}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDedication(value);
                    if (value.trim()) setShowDedicationError(false);
                  }}
                  maxLength={300}
                  rows={6}
                  placeholder={`Dear ${name || "Sara"}, ...`}
                  aria-invalid={showDedicationError}
                  aria-describedby={`dedication-count${
                    showDedicationError ? " dedication-error" : ""
                  }`}
                />
                <div className={stepStyles.messageInputFooter}>
                  <span
                    className={stepStyles.characterCount}
                    id="dedication-count"
                  >
                    {dedication.length} / 300
                  </span>
                </div>
                {showDedicationError ? (
                  <p
                    className={stepStyles.messageError}
                    id="dedication-error"
                    role="alert"
                  >
                    Please enter your message to continue.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
          {infoTooltip ? (
            <div
              id="cover-info-tooltip"
              className={stepStyles.bookFormatTooltip}
              style={{ left: infoTooltip.x, top: infoTooltip.y }}
              role="tooltip"
              onPointerDown={(event) => event.stopPropagation()}
            >
              {infoTooltip.text}
            </div>
          ) : null}
        </div>
      </div>

      <Modal
        open={Boolean(zoomedCover)}
        onClose={() => setZoomedCover(null)}
        title={zoomedCover === "front" ? "Front cover" : "Back cover"}
      >
        <div className={stepStyles.zoomModalBody}>
          <div
            className={stepStyles.zoomModalCanvas}
          >
            <Image
              src="/CoverBook.jpg"
              alt={
                zoomedCover === "front"
                  ? `Enlarged front cover for ${coverCharacterName}`
                  : "Enlarged back cover"
              }
              fill
              sizes="(max-width: 48em) 90vw, 36rem"
            />
            {zoomedCover === "front" ? (
              <span
                className={stepStyles.coverNamePreview}
                style={{ borderColor: selectedCoverColor.color }}
                aria-label={`Cover title preview: ${coverTitle}`}
              >
                {coverTitle}
              </span>
            ) : null}
          </div>
          <p className={stepStyles.zoomModalMeta}>
            Name on cover: <strong>{coverCharacterName}</strong> · Colour:{" "}
            <strong>{selectedCoverColor.label}</strong>
          </p>
        </div>
      </Modal>
    </section>
  );
}
