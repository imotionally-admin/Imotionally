"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { formatPrice } from "@/utils/formatPrice";
import {
  getCharacterPortraitPath,
  getPageArtworkPath,
  getPageTextLayout,
  getTextFontScale,
  renderNameTokens,
  splitTextIntoBlocks,
  validateRecipientName,
} from "@/lib/personalization/render";
import styles from "./PersonalizationWizard.module.css";

const STEPS = [
  { id: "character", label: "Build your character" },
  { id: "cover", label: "Choose your cover" },
  { id: "dedication", label: "Add your message" },
  { id: "review", label: "Preview & order" },
];

const COVER_COLORS = [
  { id: "pink", label: "Pink", color: "#E78AB2" },
  { id: "yellow", label: "Yellow", color: "#F2D16B" },
];

const BOOK_FORMATS = [
  { id: "soft-cover", label: "Soft cover", price: 120000 },
  { id: "hard-cover", label: "Hard cover", price: 300000 },
  { id: "ebook", label: "eBook", price: 99900 },
];

const PREVIEW_PAGE_COUNT = 4;

export default function PersonalizationWizard({ book }) {
  const character = book.characters[0];
  const previewPageCount = Math.min(PREVIEW_PAGE_COUNT, book.storyPages.length);
  const [step, setStep] = useState(0);
  const [coverColorId, setCoverColorId] = useState(
    () => COVER_COLORS.find((option) => option.color === book.cover.color)?.id ?? COVER_COLORS[0].id,
  );
  const [bookFormatId, setBookFormatId] = useState(BOOK_FORMATS[0].id);
  const [coverCharacterId, setCoverCharacterId] = useState(character.id);
  const [characterDetails, setCharacterDetails] = useState(() =>
    Object.fromEntries(
      book.characters.map((item) => [
        item.id,
        {
          name: "",
          skinTone: item.skinTones[0].id,
          hairColour: item.hairColours[0].id,
          hairStyle: item.hairStyles[0].id,
          gender: "",
        },
      ]),
    ),
  );
  const [visibleCharacterCount, setVisibleCharacterCount] = useState(1);
  const [openCharacterIndex, setOpenCharacterIndex] = useState(0);
  const [dedication, setDedication] = useState("");
  const [sender, setSender] = useState("");
  const [quantityMode, setQuantityMode] = useState("single");
  const [quantity, setQuantity] = useState(1);
  const [artworkDimensionsByPage, setArtworkDimensionsByPage] = useState({});
  const [showNameError, setShowNameError] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const primaryCharacterDetails = characterDetails[character.id];
  const selectedCoverColor =
    COVER_COLORS.find((option) => option.id === coverColorId) ?? COVER_COLORS[0];
  const selectedBookFormat =
    BOOK_FORMATS.find((option) => option.id === bookFormatId) ?? BOOK_FORMATS[0];
  const coverCharacter =
    book.characters.find((item) => item.id === coverCharacterId) ?? character;
  const coverCharacterDetails = characterDetails[coverCharacter.id];
  const coverCharacterName = coverCharacterDetails.name.trim() || "Your name";
  const coverSelection = {
    skinTone: coverCharacterDetails.skinTone,
    hairColour: coverCharacterDetails.hairColour,
    hairStyle: coverCharacterDetails.hairStyle,
  };
  const coverPreviewBook =
    coverCharacter.id === character.id
      ? book
      : {
          ...book,
          characters: [
            coverCharacter,
            ...book.characters.filter((item) => item.id !== coverCharacter.id),
          ],
        };
  const coverPortraitPath = getCharacterPortraitPath(coverPreviewBook, coverSelection);
  const availableCoverCharacters = book.characters.slice(0, visibleCharacterCount);
  const coverTitleTemplate = book.titleTemplate.replace(
    /\{\{c\d+\.name\}\}/,
    `{{${coverCharacter.id}.name}}`,
  );
  const coverTitle = renderNameTokens(
    coverTitleTemplate,
    availableCoverCharacters.map((item) => ({
      id: item.id,
      name: characterDetails[item.id].name.trim() || "Your name",
    })),
  );
  const name = primaryCharacterDetails.name;
  const selection = {
    skinTone: primaryCharacterDetails.skinTone,
    hairColour: primaryCharacterDetails.hairColour,
    hairStyle: primaryCharacterDetails.hairStyle,
  };
  const title = renderNameTokens(book.titleTemplate, [
    { id: character.id, name: name.trim() || "Your name" },
  ]);
  const nameIsValid = !validateRecipientName(name, character.nameField);
  const previewCharacterNames = availableCoverCharacters.map((item) => ({
    id: item.id,
    name: characterDetails[item.id].name,
  }));
  const previewPages = book.storyPages.slice(0, previewPageCount).map((page) => {
    const textLayout = getPageTextLayout(page);
    const pageText = renderNameTokens(textLayout.script ?? page.text, previewCharacterNames);

    return {
      page,
      textLayout,
      textBlocks: splitTextIntoBlocks(pageText, textLayout.placements.length),
    };
  });
  const minimumQuantity = quantityMode === "bulk" ? 10 : 1;
  const orderSubtotal = selectedBookFormat.price * quantity;
  const orderDiscount =
    quantityMode === "bulk" ? Math.round(orderSubtotal * 0.1) : 0;
  const orderTotal = orderSubtotal - orderDiscount;
  const portraitPath = getCharacterPortraitPath(book, selection);

  function updateCharacterDetail(characterId, field, value) {
    setCharacterDetails((current) => ({
      ...current,
      [characterId]: {
        ...current[characterId],
        [field]: value,
      },
    }));
  }

  function continueFlow() {
    if (step === 0) {
      const invalidCharacterIndex = book.characters
        .slice(0, visibleCharacterCount)
        .findIndex((item) =>
          validateRecipientName(characterDetails[item.id].name, item.nameField),
        );

      if (invalidCharacterIndex !== -1) {
        setShowNameError(true);
        setOpenCharacterIndex(invalidCharacterIndex);
        return;
      }
    }

    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function goBack() {
    setStep((current) => Math.max(current - 1, 0));
  }

  function selectQuantityMode(mode) {
    setQuantityMode(mode);
    setQuantity(mode === "bulk" ? 10 : 1);
  }

  function adjustQuantity(direction) {
    const increment = quantityMode === "bulk" ? 10 : 1;

    setQuantity((current) => {
      const next = current + direction * increment;
      return Number.isSafeInteger(next) ? Math.max(minimumQuantity, next) : current;
    });
  }

  async function downloadPdf() {
    setIsGeneratingPdf(true);
    setPdfError("");

    try {
      const { downloadPersonalizedPdf } = await import("@/lib/personalization/createPdf");
      await downloadPersonalizedPdf({
        book,
        selection,
        name: name.trim(),
        title: coverTitle,
        dedication: dedication.trim(),
        sender: sender.trim(),
      });
    } catch (error) {
      setPdfError(
        error instanceof Error ? error.message : "The personalized PDF could not be created.",
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  function renderOrderStepContent() {
    return (
      <section className={styles.orderPanel} aria-labelledby="order-title">
        <h2 className={styles.visuallyHidden} id="order-title">
          Preview and order
        </h2>
        <div className={styles.orderToolbar}>
          <div className={styles.orderPriceSummary} aria-live="polite">
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(orderSubtotal)}</strong>
            </div>
            {orderDiscount > 0 ? (
              <div>
                <span>Bulk discount (10%)</span>
                <strong>−{formatPrice(orderDiscount)}</strong>
              </div>
            ) : null}
            <div className={styles.orderTotal}>
              <span>Total</span>
              <strong>{formatPrice(orderTotal)}</strong>
            </div>
          </div>
          <div className={styles.orderToolbarActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={downloadPdf}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? "Preparing PDF…" : "Download PDF"}
            </button>
            <button
              type="button"
              className={styles.primaryButton}
              disabled
              aria-describedby="cart-unavailable"
            >
              Add to cart
            </button>
            <p className={styles.cartUnavailable} id="cart-unavailable">
              Cart checkout is not connected yet.
            </p>
          </div>
        </div>
        {pdfError ? (
          <p className={styles.errorText} role="alert">
            {pdfError}
          </p>
        ) : null}

        <div className={styles.orderColumns}>
          <div className={styles.orderDetailsColumn}>
            <section className={styles.orderSection} aria-labelledby="order-character-title">
              <div className={styles.orderSectionHeading}>
                <h3 id="order-character-title">Character details</h3>
                <button
                  type="button"
                  className={styles.editButton}
                  aria-label="Edit character details"
                  onClick={() => setStep(0)}
                >
                  <Icon name="pencil" size="sm" />
                  <span>Edit</span>
                </button>
              </div>
              <ul className={styles.orderCharacterList}>
                {book.characters.slice(0, visibleCharacterCount).map((item, index) => {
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

            <section className={styles.orderSection} aria-labelledby="order-cover-title">
              <div className={styles.orderSectionHeading}>
                <h3 id="order-cover-title">Cover details</h3>
                <button
                  type="button"
                  className={styles.editButton}
                  aria-label="Edit cover details"
                  onClick={() => setStep(1)}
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
                    className={styles.orderColorSwatch}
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

            <section className={styles.orderSection} aria-labelledby="order-message-title">
              <div className={styles.orderSectionHeading}>
                <h3 id="order-message-title">Message</h3>
                <button
                  type="button"
                  className={styles.editButton}
                  aria-label="Edit message"
                  onClick={() => setStep(2)}
                >
                  <Icon name="pencil" size="sm" />
                  <span>Edit</span>
                </button>
              </div>
              <p className={styles.orderMessageText}>
                {dedication.trim() || "No message added."}
              </p>
              {sender.trim() ? <p>From: {sender.trim()}</p> : null}
            </section>

            <section className={styles.quantitySection} aria-labelledby="quantity-title">
              <h3 id="quantity-title">Quantity</h3>
              <fieldset className={styles.quantityOptions}>
                <legend className={styles.visuallyHidden}>Choose a quantity option</legend>
                {[
                  {
                    mode: "single",
                    baseQuantity: 1,
                    label: "1 copy",
                    description: "Change quantity by 1",
                    step: 1,
                  },
                  {
                    mode: "bulk",
                    baseQuantity: 10,
                    label: "10 copies",
                    description: "10% off · change by 10",
                    step: 10,
                  },
                ].map((option) => {
                  const isSelected = quantityMode === option.mode;
                  const optionQuantity = isSelected ? quantity : option.baseQuantity;
                  const optionSubtotal = selectedBookFormat.price * optionQuantity;
                  const optionDiscount =
                    option.mode === "bulk" ? Math.round(optionSubtotal * 0.1) : 0;

                  return (
                    <div
                      className={`${styles.quantityOption} ${
                        isSelected ? styles.quantityOptionSelected : ""
                      }`}
                      key={option.mode}
                    >
                      <label className={styles.quantityModeLabel}>
                        <input
                          type="radio"
                          name="quantity-mode"
                          value={option.mode}
                          checked={isSelected}
                          onChange={() => selectQuantityMode(option.mode)}
                        />
                        <span>
                          <strong>{option.label}</strong>
                          <small>{option.description}</small>
                        </span>
                      </label>
                      <div
                        className={styles.quantityStepper}
                        role="group"
                        aria-label={`${option.label} quantity`}
                      >
                        <button
                          type="button"
                          aria-label={`Decrease quantity by ${option.step}`}
                          disabled={!isSelected || optionQuantity <= option.baseQuantity}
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
                      <strong className={styles.quantityOptionPrice}>
                        {formatPrice(optionSubtotal - optionDiscount)}
                      </strong>
                    </div>
                  );
                })}
              </fieldset>
            </section>
          </div>

          <section className={styles.orderReader} aria-labelledby="story-preview-title">
            <div className={styles.orderReaderHeading}>
              <div>
                <h3 id="story-preview-title">Story preview</h3>
                <p>Scroll to read the pages.</p>
              </div>
            </div>
            <div
              className={styles.orderPages}
              role="region"
              aria-label="Scrollable story preview"
              tabIndex={0}
            >
              {previewPages.map(({ page, textLayout, textBlocks }, pageIndex) => {
                const dimensions = artworkDimensionsByPage[page.id];
                const aspectRatio = dimensions
                  ? `${dimensions.width} / ${dimensions.height}`
                  : `${textLayout.canvas.widthPx} / ${textLayout.canvas.heightPx}`;

                return (
                  <article className={styles.orderPage} key={page.id}>
                    <div className={styles.pageArtwork} style={{ aspectRatio }}>
                      <Image
                        src={getPageArtworkPath(book, selection, page)}
                        alt={`Illustration for page ${pageIndex + 1} of ${book.title}`}
                        fill
                        sizes="(max-width: 48em) 100vw, 55vw"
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
                      <div className={styles.pageText}>
                        {dimensions &&
                          textLayout.placements.map((placement, index) => {
                            const box = placement.boxPx
                              ? {
                                  x:
                                    (placement.boxPx.x / textLayout.canvas.widthPx) * 100,
                                  y:
                                    (placement.boxPx.y / textLayout.canvas.heightPx) * 100,
                                  w:
                                    (placement.boxPx.w / textLayout.canvas.widthPx) * 100,
                                  h:
                                    (placement.boxPx.h / textLayout.canvas.heightPx) * 100,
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
                                    ((textLayout.defaults.sizePt * 100) / 720) *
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
                    <p className={styles.orderPageNumber}>Page {pageIndex + 1}</p>
                  </article>
                );
              })}
              {previewPageCount < book.storyPages.length ? (
                <div className={styles.lockedPreview}>
                  <Image
                    src={getPageArtworkPath(book, selection, book.storyPages[previewPageCount])}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 48em) 100vw, 55vw"
                    className={styles.lockedArtwork}
                  />
                  <div className={styles.lockedMessage}>
                    <h3>The rest of the story is waiting</h3>
                    <p>
                      The personalized PDF includes all {book.storyPages.length} illustrated pages.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    );
  }

  function renderCharacterEditor(currentCharacter, index) {
    const details = characterDetails[currentCharacter.id];
    const nameError = showNameError
      ? validateRecipientName(details.name, currentCharacter.nameField)
      : "";
    const currentTitle = renderNameTokens(
      book.titleTemplate,
      book.characters.slice(0, visibleCharacterCount).map((item) => ({
        id: item.id,
        name: characterDetails[item.id].name.trim() || "Your name",
      })),
    );
    const nameInputId = `recipient-name-${currentCharacter.id}`;

    return (
      <div className={styles.characterEditor} id={`character-editor-${currentCharacter.id}`}>
        {visibleCharacterCount > 1 ? (
          <div className={`${styles.panelHeading} ${styles.characterPanelHeading}`}>
            <div>
              <h3>Character {index + 1} details</h3>
              {!validateRecipientName(details.name, currentCharacter.nameField) ? (
                <p className={styles.characterNamePreview} aria-live="polite">
                  Shown in your story: <strong>{currentTitle}</strong>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className={styles.characterTopFields}>
          <div>
            <label className={styles.fieldLabel} htmlFor={nameInputId}>
              Name
            </label>
            <div className={styles.inputRow}>
              <input
                id={nameInputId}
                className={`${styles.textInput} ${nameError ? styles.inputError : ""}`}
                value={details.name}
                onChange={(event) =>
                  updateCharacterDetail(currentCharacter.id, "name", event.target.value)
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
            <p className={styles.helpText} id={`name-help-${currentCharacter.id}`}>
              Use 2–{currentCharacter.nameField.maxLength} letters only.
            </p>
          </div>
          <fieldset className={styles.genderGroup}>
            <legend className={styles.fieldLabel}>Gender</legend>
            <div className={styles.genderOptions}>
              {["Girl", "Boy"].map((option) => (
                <label
                  key={option}
                  className={`${styles.genderOption} ${
                    details.gender === option.toLowerCase() ? styles.genderSelected : ""
                  }`}
                >
                  <input
                    type="radio"
                    name={`character-gender-${currentCharacter.id}`}
                    value={option.toLowerCase()}
                    checked={details.gender === option.toLowerCase()}
                    onChange={() =>
                      updateCharacterDetail(
                        currentCharacter.id,
                        "gender",
                        option.toLowerCase(),
                      )
                    }
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className={styles.characterBuilder}>
          <div
            className={styles.characterPortrait}
            role="img"
            aria-label={
              details.gender
                ? `${details.name.trim() || details.gender} character preview`
                : "Character preview will appear after you choose a gender"
            }
          >
            {details.gender ? (
              <Image src={portraitPath} alt="" fill sizes="10rem" priority />
            ) : (
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="19" r="10" />
                <path d="M12 56c1-13 8-20 20-20s19 7 20 20" />
              </svg>
            )}
          </div>

          {details.gender ? (
            <div className={styles.characterOptions}>
              <fieldset className={styles.characterChoiceGroup}>
                <legend>Hair style</legend>
                <div className={styles.characterStyleOptions}>
                  {currentCharacter.hairStyles.map((option) => (
                    <label
                      key={option.id}
                      className={`${styles.characterOption} ${
                        details.hairStyle === option.id ? styles.characterOptionSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`hair-style-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.hairStyle === option.id}
                        onChange={() =>
                          updateCharacterDetail(currentCharacter.id, "hairStyle", option.id)
                        }
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
                <p className={styles.helpText}>
                  Both styles currently use the supplied bob illustration.
                </p>
              </fieldset>

              <fieldset className={styles.characterChoiceGroup}>
                <legend>Hair colour</legend>
                <div className={styles.characterColorOptions}>
                  {currentCharacter.hairColours.map((option) => (
                    <label
                      key={option.id}
                      className={`${styles.characterOption} ${
                        details.hairColour === option.id ? styles.characterOptionSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`hair-colour-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.hairColour === option.id}
                        onChange={() =>
                          updateCharacterDetail(currentCharacter.id, "hairColour", option.id)
                        }
                      />
                      <span
                        className={styles.characterColorPatch}
                        style={{ backgroundColor: option.color }}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={styles.characterChoiceGroup}>
                <legend>Skin colour</legend>
                <div className={styles.characterColorOptions}>
                  {currentCharacter.skinTones.map((option) => (
                    <label
                      key={option.id}
                      className={`${styles.characterOption} ${
                        details.skinTone === option.id ? styles.characterOptionSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name={`skin-tone-${currentCharacter.id}`}
                        value={option.id}
                        checked={details.skinTone === option.id}
                        onChange={() =>
                          updateCharacterDetail(currentCharacter.id, "skinTone", option.id)
                        }
                      />
                      <span
                        className={styles.characterColorPatch}
                        style={{ backgroundColor: option.color }}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          ) : (
            <div className={styles.characterOptionsPlaceholder} aria-live="polite">
              <p>Choose a gender to see the character details.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderStepContent() {
    if (step === 0) {
      return (
        <section
          className={`${styles.panel} ${styles.characterPanel}`}
          aria-labelledby="character-title"
        >
          <div className={`${styles.panelHeading} ${styles.characterPanelHeading}`}>
            <div>
              <p className={styles.eyebrow}>Step 1 of {STEPS.length}</p>
              <h2 id="character-title">Character details</h2>
              {visibleCharacterCount === 1 && nameIsValid ? (
                <p className={styles.characterNamePreview} aria-live="polite">
                  Shown in your story: <strong>{title}</strong>
                </p>
              ) : null}
            </div>
          </div>

          <div className={styles.characterSections}>
            {book.characters.slice(0, visibleCharacterCount).map((item, index) => {
              const isExpanded = openCharacterIndex === index;
              const label = characterDetails[item.id].name.trim() || `Character ${index + 1}`;

              return (
                <div className={styles.characterAccordion} key={item.id}>
                  {visibleCharacterCount > 1 ? (
                    <button
                      type="button"
                      className={`${styles.characterAccordionButton} ${
                        isExpanded ? styles.characterAccordionButtonOpen : ""
                      }`}
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setOpenCharacterIndex(isExpanded ? null : index);
                        setShowNameError(false);
                      }}
                    >
                      <span>
                        <strong>{label}</strong>
                        <small>Character {index + 1}</small>
                      </span>
                      <span aria-hidden="true">{isExpanded ? "−" : "+"}</span>
                    </button>
                  ) : null}
                  {isExpanded ? renderCharacterEditor(item, index) : null}
                </div>
              );
            })}
          </div>

          {visibleCharacterCount < book.characters.length ? (
            <button
              type="button"
              className={styles.addCharacterButton}
              onClick={() => {
                setVisibleCharacterCount((count) => count + 1);
                setOpenCharacterIndex(visibleCharacterCount);
                setShowNameError(false);
              }}
            >
              + Add next character
            </button>
          ) : null}
        </section>
      );
    }

    if (step === 2) {
      return (
        <section
          className={`${styles.panel} ${styles.messagePanel}`}
          aria-labelledby="dedication-title"
        >
          <div className={`${styles.panelHeading} ${styles.messagePanelHeading}`}>
            <div>
              <p className={styles.eyebrow}>Step 3 of {STEPS.length}</p>
              <h2 id="dedication-title">Message</h2>
            </div>
          </div>

          <label className={styles.fieldLabel} htmlFor="dedication">
            Your message
          </label>
          <textarea
            id="dedication"
            className={styles.textarea}
            value={dedication}
            onChange={(event) => setDedication(event.target.value)}
            maxLength={300}
            rows={5}
            placeholder={`Dear ${name}, ...`}
            aria-describedby="dedication-help dedication-count"
          />
          <div className={styles.inputFooter}>
            <p className={styles.helpText} id="dedication-help">
              Your message will be printed exactly as written.
            </p>
            <span className={styles.characterCount} id="dedication-count">
              {dedication.length} / 300
            </span>
          </div>
          <label className={styles.fieldLabel} htmlFor="sender">
            From / sender
          </label>
          <div className={styles.inputRow}>
            <input
              id="sender"
              className={styles.textInput}
              value={sender}
              onChange={(event) => setSender(event.target.value)}
              maxLength={40}
              placeholder="Mum & Dad"
              aria-describedby="sender-count"
            />
            <span className={styles.characterCount} id="sender-count">
              {sender.length} / 40
            </span>
          </div>
        </section>
      );
    }

    if (step === 1) {
      return (
        <section
          className={`${styles.panel} ${styles.coverPanel}`}
          aria-labelledby="cover-title"
        >
          <div className={`${styles.panelHeading} ${styles.coverPanelHeading}`}>
            <div>
              <p className={styles.eyebrow}>Step 2 of {STEPS.length}</p>
              <h2 id="cover-title">Choose your cover</h2>
            </div>
          </div>

          <div className={styles.coverLayout}>
            <div className={styles.coverControls}>
              <fieldset className={styles.coverOptionGroup}>
                <legend className={styles.coverOptionTitle}>Choose colour</legend>
                <div className={styles.coverColorOptions}>
                  {COVER_COLORS.map((option) => (
                    <label
                      key={option.id}
                      className={`${styles.coverColorOption} ${
                        coverColorId === option.id ? styles.coverOptionSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="cover-color"
                        value={option.id}
                        checked={coverColorId === option.id}
                        onChange={() => setCoverColorId(option.id)}
                      />
                      <span
                        className={styles.coverColorSwatch}
                        style={{ backgroundColor: option.color }}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={styles.coverOptionGroup}>
                <legend className={styles.coverOptionTitle}>Select book format</legend>
                <div className={styles.bookFormatOptions}>
                  {BOOK_FORMATS.map((option) => (
                    <label
                      key={option.id}
                      className={`${styles.bookFormatOption} ${
                        bookFormatId === option.id ? styles.coverOptionSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="book-format"
                        value={option.id}
                        checked={bookFormatId === option.id}
                        onChange={() => setBookFormatId(option.id)}
                      />
                      <span>{option.label}</span>
                      <strong>{formatPrice(option.price)}</strong>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={styles.coverOptionGroup}>
                <legend className={styles.coverOptionTitle}>Character name on the cover</legend>
                <div className={styles.coverCharacterOptions}>
                  {availableCoverCharacters.map((item, index) => {
                    const itemName =
                      characterDetails[item.id].name.trim() || `Character ${index + 1}`;

                    return (
                      <label
                        key={item.id}
                        className={`${styles.coverCharacterOption} ${
                          coverCharacterId === item.id ? styles.coverOptionSelected : ""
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

            <aside className={styles.coverPreview} aria-label="Character preview">
              <h3>Character preview</h3>
              <div className={styles.coverPreviewPortrait}>
                <Image
                  src={coverPortraitPath}
                  alt={`${coverCharacterName} character preview`}
                  fill
                  sizes="(max-width: 40em) 6rem, 15rem"
                />
              </div>
              <p>{coverCharacterName}</p>
            </aside>
          </div>
        </section>
      );
    }

    if (step === 3) {
      return renderOrderStepContent();
    }

    return null;
  }

  return (
    <div
      className={`${styles.page} ${step === 0 ? styles.characterPage : ""} ${
        step === 1 ? styles.coverPage : ""
      } ${step === 2 ? styles.messagePage : ""} ${step === 3 ? styles.orderPage : ""}`}
    >
      <div className={styles.container}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/books">Books</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/books/${book.slug}`}>{book.title}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Personalize</span>
        </nav>

        <header className={styles.header}>
          <div>
            <h1>Personalize your book</h1>
            <p>Start with a name, then make the character and story your own.</p>
          </div>
          <Link className={styles.backLink} href={`/books/${book.slug}`}>
            Back to book details
          </Link>
        </header>

        <ol className={styles.stepper} aria-label="Personalization steps">
          {STEPS.map((item, index) => (
            <li
              key={item.id}
              className={`${styles.step} ${step === index ? styles.stepCurrent : ""}`}
              aria-current={step === index ? "step" : undefined}
            >
              <span className={styles.stepNumber}>{index + 1}</span>
              <span className={styles.stepLabel}>{item.label}</span>
            </li>
          ))}
        </ol>
        <div
          className={
            step === 0
              ? styles.characterContent
              : step === 1
                ? styles.coverContent
                : step === 2
                  ? styles.messageContent
                  : styles.content
          }
        >
          <div
            className={
              step === 0
                ? styles.characterMainColumn
                : step === 1
                  ? styles.coverMainColumn
                  : step === 2
                    ? styles.messageMainColumn
                    : styles.mainColumn
            }
          >
            {renderStepContent()}
            {step < STEPS.length - 1 ? (
              <div className={styles.navigation}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={goBack}
                  disabled={step === 0}
                >
                  Back
                </button>
                <button type="button" className={styles.primaryButton} onClick={continueFlow}>
                  {step === 0
                    ? "Save & Next"
                    : step === 1
                      ? "Save & add your message"
                      : "Save & Next"}
                </button>
              </div>
            ) : null}
          </div>

        </div>
      </div>
    </div>
  );
}
