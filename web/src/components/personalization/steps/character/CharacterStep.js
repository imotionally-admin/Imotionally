"use client";

import Image from "next/image";
import Icon from "@/components/ui/Icon";
import {
  getCharacterPortraitPath,
  validateRecipientName,
} from "@/lib/personalization/render";
import { getCharacterGenderOptions } from "./genderOptions";
import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./CharacterStep.module.css";

function getAvailableHairStyles(hairStyles) {
  const seenCodes = new Set();

  return hairStyles.filter((style) => {
    const code = style.code ?? style.id;
    if (seenCodes.has(code)) {
      return false;
    }

    seenCodes.add(code);
    return true;
  });
}

const REQUIRED_FIELD_MESSAGE = "Please fill this field to continue";

export default function CharacterStep({
  book,
  characterDetails,
  openCharacterIndex,
  setOpenCharacterIndex,
  showValidationErrors,
  setShowValidationErrors,
  updateCharacterDetail,
}) {
  function renderCharacterEditor(currentCharacter, index) {
    const details = characterDetails[currentCharacter.id];
    const hasPortraitSelection =
      Boolean(details.skinTone) &&
      Boolean(details.hairColour) &&
      Boolean(details.hairStyle);
    const portraitPath = hasPortraitSelection
      ? getCharacterPortraitPath(book, {
          skinTone: details.skinTone,
          hairColour: details.hairColour,
          hairStyle: details.hairStyle,
        })
      : "";
    const nameError = showValidationErrors
      ? details.name.trim()
        ? validateRecipientName(details.name, currentCharacter.nameField)
        : REQUIRED_FIELD_MESSAGE
      : "";
    const genderError =
      showValidationErrors &&
      currentCharacter.gender !== "none" &&
      !details.gender
        ? REQUIRED_FIELD_MESSAGE
        : "";
    const skinToneError =
      showValidationErrors && !details.skinTone ? REQUIRED_FIELD_MESSAGE : "";
    const hairStyleError =
      showValidationErrors && !details.hairStyle ? REQUIRED_FIELD_MESSAGE : "";
    const hairColourError =
      showValidationErrors && !details.hairColour ? REQUIRED_FIELD_MESSAGE : "";
    const genderOptions = getCharacterGenderOptions(currentCharacter);
    const nameInputId = `recipient-name-${currentCharacter.id}`;
    const hairStyles = getAvailableHairStyles(currentCharacter.hairStyles);

    return (
      <div
        className={stepStyles.characterEditor}
        id={`character-editor-${currentCharacter.id}`}
      >
        <div className={stepStyles.characterBuilder}>
          <div
            className={stepStyles.characterPortrait}
            role="img"
            aria-label={
              currentCharacter.gender === "none"
                ? `${details.name.trim() || `Character ${index + 1}`} neutral preview`
                : `${details.name.trim() || details.gender || `Character ${index + 1}`} character preview`
            }
          >
            {hasPortraitSelection ? (
              <Image src={portraitPath} alt="" fill sizes="14rem" priority />
            ) : (
              <div className={stepStyles.characterPortraitPlaceholder}>
                <Icon name="user" size="lg" />
                <span>Select options to preview</span>
              </div>
            )}
          </div>

          <div className={stepStyles.characterOptions}>
            <div>
              <label
                className={`${styles.fieldLabel} ${stepStyles.characterFieldLabel}`}
                htmlFor={nameInputId}
              >
                Name
              </label>
              <div className={styles.inputRow}>
                <input
                  id={nameInputId}
                  className={`${styles.textInput} ${nameError ? styles.inputError : ""}`}
                  value={details.name}
                  onChange={(event) =>
                    updateCharacterDetail(
                      currentCharacter.id,
                      "name",
                      event.target.value,
                    )
                  }
                  maxLength={currentCharacter.nameField.maxLength}
                  autoComplete="given-name"
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? `name-error-${currentCharacter.id}` : undefined
                  }
                  placeholder="For example, Sara"
                />
                <span className={styles.characterCount}>
                  {details.name.length} / {currentCharacter.nameField.maxLength}
                </span>
              </div>
              {nameError ? (
                <p
                  className={styles.errorText}
                  id={`name-error-${currentCharacter.id}`}
                  role="alert"
                >
                  {nameError}
                </p>
              ) : null}
            </div>

            <div className={genderError ? stepStyles.fieldErrorGroup : undefined}>
              <fieldset className={stepStyles.genderGroup}>
                <legend className={styles.fieldLabel}>Gender</legend>
                <div className={stepStyles.genderOptions}>
                  {genderOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`${stepStyles.genderOption} ${
                        details.gender === option.value
                          ? stepStyles.genderSelected
                          : ""
                      } ${option.disabled ? stepStyles.genderOptionDisabled : ""}`}
                    >
                      <input
                        type="radio"
                        name={`character-gender-${currentCharacter.id}`}
                        value={option.value}
                        checked={details.gender === option.value}
                        disabled={option.disabled}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "gender",
                            option.value,
                          )
                        }
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {genderError ? (
                <p className={styles.errorText} role="alert">
                  {genderError}
                </p>
              ) : null}
            </div>

            <div className={skinToneError ? stepStyles.fieldErrorGroup : undefined}>
              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Skin tone</legend>
                <div className={stepStyles.colourPatches}>
                  {currentCharacter.skinTones.map((option) => (
                    <label
                      key={option.id}
                      className={`${stepStyles.characterOption} ${stepStyles.colourOption} ${
                        details.skinTone === option.id
                          ? stepStyles.optionSelected
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`skin-tone-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.skinTone === option.id}
                        aria-label={`${option.label} skin tone`}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "skinTone",
                            option.id,
                          )
                        }
                      />
                      <span
                        className={stepStyles.patch}
                        style={{ backgroundColor: option.color }}
                        aria-hidden="true"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
              {skinToneError ? (
                <p className={styles.errorText} role="alert">
                  {skinToneError}
                </p>
              ) : null}
            </div>

            <div className={hairStyleError ? stepStyles.fieldErrorGroup : undefined}>
              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Hairstyle</legend>
                <div className={stepStyles.hairStyles}>
                  {hairStyles.map((option) => (
                    <label
                      key={option.id}
                      className={`${stepStyles.characterOption} ${stepStyles.hairStyleOption} ${
                        details.hairStyle === option.id
                          ? stepStyles.optionSelected
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`hair-style-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.hairStyle === option.id}
                        aria-label={option.label}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "hairStyle",
                            option.id,
                          )
                        }
                      />
                      {option.label.toLowerCase() === "bob" ? (
                        <span className={stepStyles.hairStyleImage}>
                          <Image
                            src="/book/Hairstyle%201.jpeg"
                            alt=""
                            fill
                            sizes="3rem"
                          />
                        </span>
                      ) : (
                        <span>{option.label}</span>
                      )}
                    </label>
                  ))}
                </div>
              </fieldset>
              {hairStyleError ? (
                <p className={styles.errorText} role="alert">
                  {hairStyleError}
                </p>
              ) : null}
            </div>

            <div className={hairColourError ? stepStyles.fieldErrorGroup : undefined}>
              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Hair color</legend>
                <div className={stepStyles.colourPatches}>
                  {currentCharacter.hairColours.map((option) => (
                    <label
                      key={option.id}
                      className={`${stepStyles.characterOption} ${stepStyles.colourOption} ${
                        details.hairColour === option.id
                          ? stepStyles.optionSelected
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`hair-colour-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.hairColour === option.id}
                        aria-label={`${option.label} hair color`}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "hairColour",
                            option.id,
                          )
                        }
                      />
                      <span
                        className={stepStyles.patch}
                        style={{ backgroundColor: option.color }}
                        aria-hidden="true"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
              {hairColourError ? (
                <p className={styles.errorText} role="alert">
                  {hairColourError}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={stepStyles.step}>
      <section
        className={stepStyles.panel}
        aria-labelledby="character-title"
      >
        <div className={stepStyles.panelHeading}>
          <h2 id="character-title">
            Let&apos;s personalize the characters of your story!
          </h2>
          <p>Expand the characters to design them</p>
        </div>
        <div className={stepStyles.characterSections}>
          {book.characters.map((item, index) => {
            const isExpanded = openCharacterIndex === index;
            const characterName = characterDetails[item.id].name.trim();
            const label = characterName || `Create character ${index + 1}`;

            return (
              <div
                className={`${stepStyles.characterAccordion} ${
                  isExpanded ? stepStyles.characterAccordionExpanded : ""
                }`}
                key={item.id}
              >
                <button
                  type="button"
                  className={`${stepStyles.characterAccordionButton} ${
                    isExpanded ? stepStyles.characterAccordionButtonOpen : ""
                  }`}
                  aria-expanded={isExpanded}
                  onClick={() => {
                    setOpenCharacterIndex(isExpanded ? null : index);
                    setShowValidationErrors(false);
                  }}
                >
                  <span className={stepStyles.characterAccordionIdentity}>
                    <span
                      className={stepStyles.characterAccordionAvatar}
                      aria-hidden="true"
                    >
                      <Icon name="user" size="sm" />
                    </span>
                    <strong>{label}</strong>
                  </span>
                  <span className={stepStyles.characterAccordionChevron}>
                    <Icon name="chevron" size="sm" />
                  </span>
                </button>
                <div
                  className={`${stepStyles.characterAccordionContent} ${
                    isExpanded ? stepStyles.characterAccordionContentOpen : ""
                  }`}
                  aria-hidden={!isExpanded}
                  inert={!isExpanded}
                >
                  <div className={stepStyles.characterAccordionContentInner}>
                    {renderCharacterEditor(item, index)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
