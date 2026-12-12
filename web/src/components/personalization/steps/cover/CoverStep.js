"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import { formatPrice } from "@/utils/formatPrice";
import stepStyles from "./CoverStep.module.css";

export default function CoverStep({
  coverColors,
  bookFormats,
  coverColorId,
  setCoverColorId,
  bookFormatId,
  setBookFormatId,
  availableCoverCharacters,
  characterDetails,
  coverCharacterId,
  setCoverCharacterId,
  name,
  dedication,
  setDedication,
}) {
  const [formatTooltip, setFormatTooltip] = useState(null);
  const [zoomedCover, setZoomedCover] = useState(null);

  const selectedCoverColor =
    coverColors.find((option) => option.id === coverColorId) ?? coverColors[0];
  const coverCharacterName =
    characterDetails[coverCharacterId]?.name.trim() || "Your character";

  useEffect(() => {
    if (!formatTooltip) return undefined;

    function closeTooltip() {
      setFormatTooltip(null);
    }

    window.addEventListener("pointerdown", closeTooltip);
    window.addEventListener("scroll", closeTooltip, true);
    return () => {
      window.removeEventListener("pointerdown", closeTooltip);
      window.removeEventListener("scroll", closeTooltip, true);
    };
  }, [formatTooltip]);

  function openTooltipFromElement(option, element) {
    const rect = element.getBoundingClientRect();
    const tooltipWidth = Math.min(224, window.innerWidth - 32);
    const x = Math.max(
      16,
      Math.min(rect.right - tooltipWidth, window.innerWidth - tooltipWidth - 16),
    );
    const y = Math.min(rect.bottom + 8, window.innerHeight - 96);

    setFormatTooltip({ id: option.id, text: option.description, x, y });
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
              style={{ borderColor: selectedCoverColor.color }}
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
              style={{ borderColor: selectedCoverColor.color }}
            >
              <Image
                src="/CoverBook.jpg"
                alt={`Front cover preview for ${coverCharacterName} in ${selectedCoverColor.label}`}
                fill
                sizes="(max-width: 63.999em) 48vw, 45vw"
              />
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
          <figure
            className={`${stepStyles.coverPreviewItem} ${stepStyles.dedicationPreviewItem}`}
          >
            <div className={stepStyles.dedicationPreview}>
              <p>For {name || "your reader"}</p>
              <p>{dedication || "Your loving message will appear here."}</p>
            </div>
            <figcaption>Dedication</figcaption>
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
                    aria-expanded={formatTooltip?.id === option.id}
                    onPointerDown={(event) => event.stopPropagation()}
                    onMouseEnter={(event) =>
                      openTooltipFromElement(option, event.currentTarget)
                    }
                    onMouseLeave={() => setFormatTooltip(null)}
                    onFocus={(event) =>
                      openTooltipFromElement(option, event.currentTarget)
                    }
                    onBlur={() => setFormatTooltip(null)}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (formatTooltip?.id === option.id) {
                        setFormatTooltip(null);
                      } else {
                        openTooltipFromElement(option, event.currentTarget);
                      }
                    }}
                  >
                    <Icon name="info" size="sm" />
                  </button>
                </div>
              ))}
            </div>
            {formatTooltip ? (
              <div
                className={stepStyles.bookFormatTooltip}
                style={{ left: formatTooltip.x, top: formatTooltip.y }}
                role="tooltip"
                onPointerDown={(event) => event.stopPropagation()}
              >
                {formatTooltip.text}
              </div>
            ) : null}
          </fieldset>

          <div className={stepStyles.coverMessageSection}>
            <div className={stepStyles.messageFields}>
              <div className={stepStyles.messageTextareaGroup}>
                <label
                  className={stepStyles.messageFloatingLabel}
                  htmlFor="dedication"
                >
                  Your message
                </label>
                <textarea
                  id="dedication"
                  className={stepStyles.messageTextarea}
                  value={dedication}
                  onChange={(event) => setDedication(event.target.value)}
                  maxLength={300}
                  rows={6}
                  placeholder={`Dear ${name || "Sara"}, ...`}
                  aria-describedby="dedication-count"
                />
                <div className={stepStyles.messageInputFooter}>
                  <span
                    className={stepStyles.characterCount}
                    id="dedication-count"
                  >
                    {dedication.length} / 300
                  </span>
                </div>
              </div>
            </div>
          </div>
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
            style={{ borderColor: selectedCoverColor.color }}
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
