"use client";

import Link from "next/link";
import { useState } from "react";
import {
  renderNameTokens,
  validateRecipientName,
} from "@/lib/personalization/render";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import styles from "./PersonalizationWizard.module.css";
import CharacterStep from "./steps/character/CharacterStep";
import CoverStep from "./steps/cover/CoverStep";
import ReviewStep from "./steps/review/ReviewStep";
import { BOOK_FORMATS, COVER_COLORS } from "./steps/cover/options";

const STEPS = [
  { id: "character", label: "Build your character" },
  { id: "cover", label: "Add Cover & Message" },
  { id: "review", label: "Preview & Order" },
];

export default function PersonalizationWizard({ book }) {
  const character = book.characters[0];
  const [step, setStep] = useState(0);
  const [coverColorId, setCoverColorId] = useState(
    () =>
      COVER_COLORS.find((option) => option.color === book.cover.color)?.id ??
      COVER_COLORS[0].id,
  );
  const [bookFormatId, setBookFormatId] = useState(
    () =>
      BOOK_FORMATS.find((option) => option.id === "soft-cover")?.id ??
      BOOK_FORMATS[0].id,
  );
  const [coverCharacterId, setCoverCharacterId] = useState(character.id);
  const [characterDetails, setCharacterDetails] = useState(() =>
    Object.fromEntries(
      book.characters.map((item) => [
        item.id,
        {
          name: "",
          skinTone: "",
          hairColour: "",
          hairStyle: "",
          gender: "",
        },
      ]),
    ),
  );
  const [openCharacterIndex, setOpenCharacterIndex] = useState(null);
  const [dedication, setDedication] = useState("");
  const [showDedicationError, setShowDedicationError] = useState(false);
  const [artworkDimensionsByPage, setArtworkDimensionsByPage] = useState({});
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [showCharacterSaveConfirmation, setShowCharacterSaveConfirmation] =
    useState(false);
  const [hasConfirmedCharacterSave, setHasConfirmedCharacterSave] =
    useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const primaryCharacterDetails = characterDetails[character.id];
  const selectedCoverColor =
    COVER_COLORS.find((option) => option.id === coverColorId) ??
    COVER_COLORS[0];
  const selectedBookFormat =
    BOOK_FORMATS.find((option) => option.id === bookFormatId) ??
    BOOK_FORMATS[0];
  const coverCharacter =
    book.characters.find((item) => item.id === coverCharacterId) ?? character;
  const coverCharacterDetails = characterDetails[coverCharacter.id];
  const coverCharacterName = coverCharacterDetails.name.trim() || "Your name";
  const availableCoverCharacters = book.characters;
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
      const invalidCharacterIndex = book.characters.findIndex((item) => {
        const details = characterDetails[item.id];
        return (
          validateRecipientName(details.name, item.nameField) ||
          (item.gender !== "none" && !details.gender) ||
          !details.skinTone ||
          !details.hairStyle ||
          !details.hairColour
        );
      });

      if (invalidCharacterIndex !== -1) {
        setShowValidationErrors(true);
        setOpenCharacterIndex(invalidCharacterIndex);
        return;
      }

      setShowValidationErrors(false);

      if (!hasConfirmedCharacterSave) {
        setShowCharacterSaveConfirmation(true);
        return;
      }
    }

    if (step === 1) {
      if (!dedication.trim()) {
        setShowDedicationError(true);
        return;
      }

      setShowDedicationError(false);
    }

    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function confirmCharacterSave() {
    setHasConfirmedCharacterSave(true);
    setShowCharacterSaveConfirmation(false);
    setStep(1);
  }

  function clearValidationErrors() {
    setShowValidationErrors(false);
    setShowDedicationError(false);
  }

  function goBack() {
    setStep((current) => Math.max(current - 1, 0));
  }

  async function downloadPdf() {
    setIsGeneratingPdf(true);
    setPdfError("");

    try {
      const { downloadPersonalizedPdf } =
        await import("@/lib/personalization/createPdf");
      await downloadPersonalizedPdf({
        book,
        selection,
        name: name.trim(),
        title: coverTitle,
        dedication: dedication.trim(),
        sender: "",
      });
    } catch (error) {
      setPdfError(
        error instanceof Error
          ? error.message
          : "The personalized PDF could not be created.",
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  function renderStepContent() {
    if (step === 0) {
      return (
        <CharacterStep
          book={book}
          characterDetails={characterDetails}
          openCharacterIndex={openCharacterIndex}
          setOpenCharacterIndex={setOpenCharacterIndex}
          showValidationErrors={showValidationErrors}
          setShowValidationErrors={setShowValidationErrors}
          updateCharacterDetail={updateCharacterDetail}
        />
      );
    }

    if (step === 1) {
      return (
        <CoverStep
          coverColors={COVER_COLORS}
          bookFormats={BOOK_FORMATS}
          coverColorId={coverColorId}
          setCoverColorId={setCoverColorId}
          bookFormatId={bookFormatId}
          setBookFormatId={setBookFormatId}
          availableCoverCharacters={availableCoverCharacters}
          characterDetails={characterDetails}
          coverCharacterId={coverCharacterId}
          setCoverCharacterId={setCoverCharacterId}
          name={name}
          dedication={dedication}
          setDedication={setDedication}
          showDedicationError={showDedicationError}
          setShowDedicationError={setShowDedicationError}
        />
      );
    }

    return (
      <ReviewStep
        book={book}
        coverTitle={coverTitle}
        selection={selection}
        characterDetails={characterDetails}
        visibleCharacterCount={book.characters.length}
        coverCharacterName={coverCharacterName}
        selectedCoverColor={selectedCoverColor}
        selectedBookFormat={selectedBookFormat}
        dedication={dedication}
        artworkDimensionsByPage={artworkDimensionsByPage}
        setArtworkDimensionsByPage={setArtworkDimensionsByPage}
        onEditStep={setStep}
        isGeneratingPdf={isGeneratingPdf}
        pdfError={pdfError}
        onDownloadPdf={downloadPdf}
      />
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <h1>Personalize {book.title}</h1>
          </div>
          <Link
            className={styles.closeButton}
            href={`/books/${book.slug}`}
            aria-label="Close personalization and return to book details"
            onClick={clearValidationErrors}
          >
            <Icon name="close" />
          </Link>
        </header>

        <ol
          className={styles.stepper}
          data-step={step + 1}
          aria-label="Personalization steps"
        >
          {STEPS.map((item, index) => (
            <li
              key={item.id}
              className={`${styles.step} ${step === index ? styles.stepCurrent : ""} ${step > index ? styles.stepComplete : ""}`}
              aria-current={step === index ? "step" : undefined}
            >
              <span
                className={`${styles.stepNumber} ${step > index ? styles.stepCompleteNumber : ""
                  }`}
              >
                {step > index ? (
                  <span className={styles.stepCheckmark}>✓</span>
                ) : (
                  index + 1
                )}
              </span>
              <span className={styles.stepLabel}>{item.label}</span>
            </li>
          ))}
        </ol>
        <div className={styles.content}>
          <div className={styles.mainColumn}>
            {renderStepContent()}
            <div className={styles.navigation}>
              {step > 0 ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={goBack}
                >
                  Back
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={continueFlow}
                >
                  Save & Next
                </button>
              ) : (
                <button type="button" className={styles.primaryButton} disabled>
                  <Icon name="cart" size="sm" />
                  Add to cart
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <Modal
        open={showCharacterSaveConfirmation}
        onClose={() => setShowCharacterSaveConfirmation(false)}
        title="Save and continue?"
        footer={
          <>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setShowCharacterSaveConfirmation(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={confirmCharacterSave}
            >
              Yes, save &amp; continue
            </button>
          </>
        }
      >
        <p>Your character choices will be saved before moving to the next step.</p>
      </Modal>
    </div>
  );
}
