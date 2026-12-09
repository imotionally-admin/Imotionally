"use client";

import Image from "next/image";
import { useState } from "react";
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
  sender,
  setSender,
}) {
  const [formatTooltip, setFormatTooltip] = useState(null);
  const [zoomedCover, setZoomedCover] = useState(null);

  const selectedCoverColor =
    coverColors.find((option) => option.id === coverColorId) ?? coverColors[0];
  const coverCharacterName =
    characterDetails[coverCharacterId]?.name.trim() || "Your character";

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
            <div
              className={`${stepStyles.coverPreviewCanvas} ${stepStyles.dedicationPreview}`}
            >
              <p>For {name || "your reader"}</p>
              <p>{dedication || "Your loving message will appear here."}</p>
              {sender ? <p>From, {sender}</p> : null}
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
                <label
                  key={option.id}
                  className={`${stepStyles.bookFormatOption} ${
                    bookFormatId === option.id
                      ? stepStyles.coverOptionSelected
                      : ""
                  }`}
                  onMouseEnter={(event) =>
                    setFormatTooltip({
                      text: option.description,
                      x: Math.min(event.clientX, window.innerWidth - 236),
                      y: Math.min(event.clientY, window.innerHeight - 96),
                    })
                  }
                  onMouseMove={(event) =>
                    setFormatTooltip((current) =>
                      current
                        ? {
                            ...current,
                            x: Math.min(event.clientX, window.innerWidth - 236),
                            y: Math.min(event.clientY, window.innerHeight - 96),
                          }
                        : current,
                    )
                  }
                  onMouseLeave={() => setFormatTooltip(null)}
                >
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
              ))}
            </div>
            {formatTooltip ? (
              <div
                className={stepStyles.bookFormatTooltip}
                style={{ left: formatTooltip.x + 12, top: formatTooltip.y + 12 }}
                role="tooltip"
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
              <div className={stepStyles.messageSenderRow}>
                <label
                  className={stepStyles.senderFloatingLabel}
                  htmlFor="sender"
                >
                  From
                </label>
                <input
                  id="sender"
                  className={stepStyles.messageSenderInput}
                  value={sender}
                  onChange={(event) => setSender(event.target.value)}
                  maxLength={40}
                  placeholder="Mum & Dad"
                  aria-describedby="sender-count"
                />
                <span
                  className={stepStyles.messageSenderCount}
                  id="sender-count"
                >
                  {sender.length} / 40
                </span>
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
