"use client";

import Link from "next/link";
import { useState } from "react";
import {
  getCharacterPortraitPath,
  renderNameTokens,
  validateRecipientName,
} from "@/lib/personalization/render";
import Icon from "@/components/ui/Icon";
import styles from "./PersonalizationWizard.module.css";
import CharacterStep from "./steps/character/CharacterStep";
import { getInitialCharacterGender } from "./steps/character/genderOptions";
import CoverStep from "./steps/cover/CoverStep";
import DedicationStep from "./steps/dedication/DedicationStep";
import ReviewStep from "./steps/review/ReviewStep";
import { BOOK_FORMATS, COVER_COLORS } from "./steps/cover/options";

const STEPS = [
  { id: "character", label: "Build your character" },
  { id: "cover", label: "Choose your cover" },
  { id: "dedication", label: "Add your message" },
  { id: "review", label: "Preview & order" },
];

export default function PersonalizationWizard({ book }) {
  const character = book.characters[0];
  const [step, setStep] = useState(0);
  const [coverColorId, setCoverColorId] = useState(
    () =>
      COVER_COLORS.find((option) => option.color === book.cover.color)?.id ??
      COVER_COLORS[0].id,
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
          gender: getInitialCharacterGender(item),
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
    COVER_COLORS.find((option) => option.id === coverColorId) ??
    COVER_COLORS[0];
  const selectedBookFormat =
    BOOK_FORMATS.find((option) => option.id === bookFormatId) ??
    BOOK_FORMATS[0];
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
  const coverPortraitPath = getCharacterPortraitPath(
    coverPreviewBook,
    coverSelection,
  );
  const availableCoverCharacters = book.characters.slice(
    0,
    visibleCharacterCount,
  );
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
        sender: sender.trim(),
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
          visibleCharacterCount={visibleCharacterCount}
          setVisibleCharacterCount={setVisibleCharacterCount}
          openCharacterIndex={openCharacterIndex}
          setOpenCharacterIndex={setOpenCharacterIndex}
          showNameError={showNameError}
          setShowNameError={setShowNameError}
          updateCharacterDetail={updateCharacterDetail}
          nameIsValid={nameIsValid}
          title={title}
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
          coverCharacterName={coverCharacterName}
          coverPortraitPath={coverPortraitPath}
        />
      );
    }

    if (step === 2) {
      return (
        <DedicationStep
          name={name}
          dedication={dedication}
          setDedication={setDedication}
          sender={sender}
          setSender={setSender}
        />
      );
    }

    return (
      <ReviewStep
        book={book}
        coverTitle={coverTitle}
        selection={selection}
        characterDetails={characterDetails}
        visibleCharacterCount={visibleCharacterCount}
        coverCharacterName={coverCharacterName}
        selectedCoverColor={selectedCoverColor}
        selectedBookFormat={selectedBookFormat}
        dedication={dedication}
        sender={sender}
        quantityMode={quantityMode}
        setQuantityMode={setQuantityMode}
        quantity={quantity}
        setQuantity={setQuantity}
        artworkDimensionsByPage={artworkDimensionsByPage}
        setArtworkDimensionsByPage={setArtworkDimensionsByPage}
        onEditStep={setStep}
        isGeneratingPdf={isGeneratingPdf}
        pdfError={pdfError}
        onDownloadPdf={downloadPdf}
      />
    );
  }

  const pageStepClass =
    step === 0
      ? styles.characterPage
      : step === 1
        ? styles.coverPage
        : step === 2
          ? styles.messagePage
          : styles.orderPage;
  const contentClass =
    step === 0
      ? styles.characterContent
      : step === 1
        ? styles.coverContent
        : step === 2
          ? styles.messageContent
          : styles.content;
  const mainColumnClass =
    step === 0
      ? styles.characterMainColumn
      : step === 1
        ? styles.coverMainColumn
        : step === 2
          ? styles.messageMainColumn
          : styles.mainColumn;

  return (
    <div className={`${styles.page} ${pageStepClass}`}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <h1>Personalize {book.title}</h1>
          </div>
          <Link
            className={styles.closeButton}
            href={`/books/${book.slug}`}
            aria-label="Close personalization and return to book details"
          >
            <Icon name="close" />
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
        <div className={contentClass}>
          <div className={mainColumnClass}>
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
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={continueFlow}
                >
                  Save & Next
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
