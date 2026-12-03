"use client";

import Image from "next/image";
import Icon from "@/components/ui/Icon";
import {
  getCharacterPortraitPath,
  renderNameTokens,
  validateRecipientName,
} from "@/lib/personalization/render";
import { getCharacterGenderOptions } from "./genderOptions";
import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./CharacterStep.module.css";

export default function CharacterStep({
  book,
  characterDetails,
  visibleCharacterCount,
  setVisibleCharacterCount,
  openCharacterIndex,
  setOpenCharacterIndex,
  showNameError,
  setShowNameError,
  updateCharacterDetail,
  nameIsValid,
  title,
}) {
  function renderCharacterEditor(currentCharacter, index) {
    const details = characterDetails[currentCharacter.id];
    const portraitPath = getCharacterPortraitPath(book, {
      skinTone: details.skinTone,
      hairColour: details.hairColour,
      hairStyle: details.hairStyle,
    });
    const nameError = showNameError
      ? validateRecipientName(details.name, currentCharacter.nameField)
      : "";
    const genderOptions = getCharacterGenderOptions(currentCharacter);
    const currentTitle = renderNameTokens(
      book.titleTemplate,
      book.characters.slice(0, visibleCharacterCount).map((item) => ({
        id: item.id,
        name: characterDetails[item.id].name.trim() || "Your name",
      })),
    );
    const nameInputId = `recipient-name-${currentCharacter.id}`;
    const hairStyles = getAvailableHairStyles(currentCharacter.hairStyles);

    return (
      <div
        className={`${stepStyles.characterEditor} ${
          visibleCharacterCount > 1 ? stepStyles.characterEditorExpanded : ""
        }`}
        id={`character-editor-${currentCharacter.id}`}
      >
        {visibleCharacterCount > 1 ? (
          <div className={`${styles.panelHeading} ${stepStyles.panelHeading}`}>
            <div>
              <h3>Character {index + 1} details</h3>
              {!validateRecipientName(
                details.name,
                currentCharacter.nameField,
              ) ? (
                <p
                  className={stepStyles.characterNamePreview}
                  aria-live="polite"
                >
                  Shown in your story: <strong>{currentTitle}</strong>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className={stepStyles.characterTopFields}>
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
                onBlur={() => setShowNameError(true)}
                maxLength={currentCharacter.nameField.maxLength}
                autoComplete="given-name"
                aria-invalid={Boolean(nameError)}
                aria-describedby={
                  nameError
                    ? `name-error-${currentCharacter.id} name-help-${currentCharacter.id}`
                    : `name-help-${currentCharacter.id}`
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
            <p
              className={`${styles.helpText} ${stepStyles.characterFieldHelp}`}
              id={`name-help-${currentCharacter.id}`}
            >
              Use 2–{currentCharacter.nameField.maxLength} letters only.
            </p>
          </div>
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
        </div>

        {details.gender || currentCharacter.gender === "none" ? (
          <div className={stepStyles.characterBuilder}>
            <div
              className={stepStyles.characterPortrait}
              role="img"
              aria-label={
                currentCharacter.gender === "none"
                  ? `${details.name.trim() || "Character"} neutral preview`
                  : `${details.name.trim() || details.gender} character preview`
              }
            >
              <Image src={portraitPath} alt="" fill sizes="12rem" priority />
            </div>

            <div
              className={`${stepStyles.characterOptions} ${stepStyles.options}`}
            >
              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Hair style</legend>
                <div
                  className={`${stepStyles.characterStyleOptions} ${stepStyles.hairStyles}`}
                >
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
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Hair colour</legend>
                <div
                  className={`${stepStyles.characterColorOptions} ${stepStyles.colourPatches}`}
                >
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
                        aria-label={`${option.label} hair colour`}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "hairColour",
                            option.id,
                          )
                        }
                      />
                      <span
                        className={`${stepStyles.characterColorPatch} ${stepStyles.patch}`}
                        style={{ backgroundColor: option.color }}
                        aria-hidden="true"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={stepStyles.characterChoiceGroup}>
                <legend>Skin colour</legend>
                <div
                  className={`${stepStyles.characterColorOptions} ${stepStyles.colourPatches}`}
                >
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
                        aria-label={`${option.label} skin colour`}
                        onChange={() =>
                          updateCharacterDetail(
                            currentCharacter.id,
                            "skinTone",
                            option.id,
                          )
                        }
                      />
                      <span
                        className={`${stepStyles.characterColorPatch} ${stepStyles.patch}`}
                        style={{ backgroundColor: option.color }}
                        aria-hidden="true"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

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

  return (
    <div className={stepStyles.step}>
      <section
        className={`${styles.panel} ${stepStyles.panel} ${
          visibleCharacterCount > 1 ? stepStyles.panelScrollable : ""
        }`}
        aria-labelledby="character-title"
      >
        <div className={`${styles.panelHeading} ${stepStyles.panelHeading}`}>
          <div>
            <p className={`${styles.eyebrow} ${stepStyles.characterEyebrow}`}>
              Step 1 of 4
            </p>
            <h2 id="character-title">First, let’s build your own character</h2>
            {visibleCharacterCount === 1 && nameIsValid ? (
              <p className={stepStyles.characterNamePreview} aria-live="polite">
                Shown in your story: <strong>{title}</strong>
              </p>
            ) : null}
          </div>
        </div>

        <div
          className={`${stepStyles.characterSections} ${
            visibleCharacterCount > 1
              ? stepStyles.scrollableCharacterSections
              : ""
          }`}
        >
          {book.characters
            .slice(0, visibleCharacterCount)
            .map((item, index) => {
              const isExpanded = openCharacterIndex === index;
              const label =
                characterDetails[item.id].name.trim() ||
                `Character ${index + 1}`;

              return (
                <div
                  className={`${stepStyles.characterAccordion} ${
                    isExpanded && visibleCharacterCount > 1
                      ? stepStyles.characterAccordionExpanded
                      : ""
                  }`}
                  key={item.id}
                >
                  {visibleCharacterCount > 1 ? (
                    <button
                      type="button"
                      className={`${stepStyles.characterAccordionButton} ${
                        isExpanded
                          ? stepStyles.characterAccordionButtonOpen
                          : ""
                      }`}
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setOpenCharacterIndex(isExpanded ? null : index);
                        setShowNameError(false);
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
                  ) : null}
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
        <div className={stepStyles.addCharacterBar}>
          <button
            type="button"
            className={stepStyles.addCharacterButton}
            disabled={visibleCharacterCount >= book.characters.length}
            onClick={() => {
              setVisibleCharacterCount((count) => count + 1);
              setOpenCharacterIndex(visibleCharacterCount);
              setShowNameError(false);
            }}
          >
            + Add next character
          </button>
        </div>
      </section>
    </div>
  );
}
