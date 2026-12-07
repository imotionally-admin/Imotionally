"use client";

import Image from "next/image";
import { formatPrice } from "@/utils/formatPrice";
import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./CoverStep.module.css";
import { DedicationFields } from "../dedication/DedicationStep";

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
  coverCharacterName,
  coverPortraitPath,
  name,
  dedication,
  setDedication,
  sender,
  setSender,
}) {
  return (
    <section
      className={stepStyles.panel}
      aria-labelledby="cover-title"
    >
      <div className={stepStyles.coverPanelHeading}>
        <div>
          <p className={stepStyles.eyebrow}>Step 2 of 4</p>
          <h2 id="cover-title">Great! now add a loving message for the receiver</h2>
        </div>
      </div>

      <div className={stepStyles.coverLayout}>
        <div className={stepStyles.coverControls}>
          <div className={stepStyles.coverMessageSection}>
            <h3>Add a message</h3>
            <DedicationFields {...{ name, dedication, setDedication, sender, setSender }} compact />
          </div>
          <fieldset className={stepStyles.coverOptionGroup}>
            <legend>Choose colour</legend>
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
            <legend>Select book format</legend>
            <div className={stepStyles.bookFormatOptions}>
              {bookFormats.map((option) => (
                <label
                  key={option.id}
                  className={`${stepStyles.bookFormatOption} ${
                    bookFormatId === option.id
                      ? stepStyles.coverOptionSelected
                      : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="book-format"
                    value={option.id}
                    checked={bookFormatId === option.id}
                    onChange={() => setBookFormatId(option.id)}
                  />
                  <span className={stepStyles.bookFormatImage}>
                    <Image
                      src={option.image}
                      alt=""
                      fill
                      sizes="(max-width: 40em) 28vw, 18vw"
                    />
                  </span>
                  <span className={stepStyles.bookFormatDetails}>
                    <span>{option.label}</span>
                    <strong>{formatPrice(option.price)}</strong>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={stepStyles.coverOptionGroup}>
            <legend>Character name on the cover</legend>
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
        </div>

        <aside
          className={stepStyles.coverPreview}
          aria-label="Character preview"
        >
          <h3>Character preview</h3>
          <div className={stepStyles.coverPreviewPortrait}>
            <Image
              src={coverPortraitPath}
              alt={`${coverCharacterName} character preview`}
              fill
              sizes="(max-width: 40em) 8rem, (max-width: 56em) 11rem, 16rem"
            />
          </div>
          <p>{coverCharacterName}</p>
        </aside>
      </div>
    </section>
  );
}
