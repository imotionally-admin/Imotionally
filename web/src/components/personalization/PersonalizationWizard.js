"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  renderNameTokens,
  validateRecipientName,
} from "@/lib/personalization/render";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import { getCharacterGenderOptions } from "./steps/character/genderOptions";
import styles from "./PersonalizationWizard.module.css";
import CharacterStep from "./steps/character/CharacterStep";
import CoverStep from "./steps/cover/CoverStep";
import ReviewStep from "./steps/review/ReviewStep";
import { BOOK_FORMATS, COVER_COLORS } from "@/lib/data/bookOptions";

const STEPS = [
  { id: "character", label: "Build your character" },
  { id: "cover", label: "Add Cover & Message" },
  { id: "review", label: "Preview & Order" },
];

function createCharacterDetails(book) {
  return Object.fromEntries(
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
  );
}

function isValidPersonalizationDraft(draft, book) {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return false;
  if (!COVER_COLORS.some((option) => option.id === draft.coverColorId)) {
    return false;
  }
  if (!BOOK_FORMATS.some((option) => option.id === draft.bookFormatId)) {
    return false;
  }
  if (!book.characters.some((item) => item.id === draft.coverCharacterId)) {
    return false;
  }
  if (
    typeof draft.dedication !== "string" ||
    draft.dedication.length > 300 ||
    (draft.quantity !== undefined &&
      (!Number.isSafeInteger(draft.quantity) || draft.quantity < 1)) ||
    !draft.characterDetails ||
    typeof draft.characterDetails !== "object" ||
    Array.isArray(draft.characterDetails)
  ) {
    return false;
  }

  return book.characters.every((character) => {
    const details = draft.characterDetails[character.id];
    if (!details || typeof details !== "object" || Array.isArray(details)) {
      return false;
    }

    return (
      typeof details.name === "string" &&
      typeof details.skinTone === "string" &&
      (!details.skinTone ||
        character.skinTones.some((option) => option.id === details.skinTone)) &&
      typeof details.hairColour === "string" &&
      (!details.hairColour ||
        character.hairColours.some(
          (option) => option.id === details.hairColour,
        )) &&
      typeof details.hairStyle === "string" &&
      (!details.hairStyle ||
        character.hairStyles.some((option) => option.id === details.hairStyle)) &&
      typeof details.gender === "string" &&
      (!details.gender ||
        getCharacterGenderOptions(character).some(
          (option) => option.value === details.gender,
        ))
    );
  });
}

export default function PersonalizationWizard({ book }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const character = book.characters[0];
  const draftStorageKey = `imotionally:personalization-draft:${book.slug}`;
  const requestedFormatId = searchParams.get("format");
  const requestedQuantity = Number(searchParams.get("quantity"));
  const initialFormatId = BOOK_FORMATS.some(
    (option) => option.id === requestedFormatId,
  )
    ? requestedFormatId
    : BOOK_FORMATS.find((option) => option.id === "soft-cover")?.id ??
      BOOK_FORMATS[0].id;
  const initialQuantity =
    Number.isSafeInteger(requestedQuantity) && requestedQuantity > 0
      ? requestedQuantity
      : 1;
  const [step, setStep] = useState(0);
  const [coverColorId, setCoverColorId] = useState(
    () =>
      COVER_COLORS.find((option) => option.color === book.cover.color)?.id ??
      COVER_COLORS[0].id,
  );
  const [bookFormatId, setBookFormatId] = useState(initialFormatId);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [coverCharacterId, setCoverCharacterId] = useState(character.id);
  const [characterDetails, setCharacterDetails] = useState(() =>
    createCharacterDetails(book),
  );
  const [openCharacterIndex, setOpenCharacterIndex] = useState(null);
  const [dedication, setDedication] = useState("");
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [showDedicationError, setShowDedicationError] = useState(false);
  const [savedDraftSignature, setSavedDraftSignature] = useState(null);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState("");
  const [draftLoadError, setDraftLoadError] = useState("");
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const initialDraftSignatureRef = useRef(null);

  if (initialDraftSignatureRef.current === null) {
    initialDraftSignatureRef.current = JSON.stringify({
      coverColorId,
      bookFormatId,
      quantity,
      coverCharacterId,
      characterDetails,
      dedication,
    });
  }

  // Restore browser-only draft data after hydration; the server render uses defaults.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let serializedDraft;
    try {
      serializedDraft = window.localStorage.getItem(draftStorageKey);
    } catch {
      setDraftLoadError(
        "Saved choices could not be accessed. You can continue with new choices.",
      );
      return;
    }

    if (!serializedDraft) {
      setSavedDraftSignature(initialDraftSignatureRef.current);
      return;
    }

    let draft;
    try {
      draft = JSON.parse(serializedDraft);
    } catch {
      setDraftLoadError(
        "Saved choices could not be read. You can continue with new choices.",
      );
      setSavedDraftSignature(initialDraftSignatureRef.current);
      return;
    }

    if (!isValidPersonalizationDraft(draft, book)) {
      setDraftLoadError(
        "Saved choices are no longer compatible with this book. You can continue with new choices.",
      );
      setSavedDraftSignature(initialDraftSignatureRef.current);
      return;
    }

    setCoverColorId(draft.coverColorId);
    setBookFormatId(draft.bookFormatId);
    setQuantity(draft.quantity ?? initialQuantity);
    setCoverCharacterId(draft.coverCharacterId);
    setCharacterDetails(draft.characterDetails);
    setDedication(draft.dedication);
    setSavedDraftSignature(
      JSON.stringify({ ...draft, quantity: draft.quantity ?? initialQuantity }),
    );
  }, [book, draftStorageKey, initialQuantity]);
  /* eslint-enable react-hooks/set-state-in-effect */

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
  const currentDraft = {
    coverColorId,
    bookFormatId,
    quantity,
    coverCharacterId,
    characterDetails,
    dedication,
  };
  const currentDraftSignature = JSON.stringify(currentDraft);
  const hasUnsavedChanges =
    savedDraftSignature !== null &&
    currentDraftSignature !== savedDraftSignature;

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

  function clearValidationErrors() {
    setShowValidationErrors(false);
    setShowDedicationError(false);
  }

  function saveAndExit() {
    try {
      window.localStorage.setItem(draftStorageKey, currentDraftSignature);
    } catch {
      setDraftSaveError(
        "Your choices could not be saved in this browser. Try again or leave without saving.",
      );
      return;
    }

    clearValidationErrors();
    setSavedDraftSignature(currentDraftSignature);
    setDraftSaveError("");
    setShowExitConfirmation(false);
    router.push(`/books/${book.slug}`);
  }

  function leaveWithoutSaving() {
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Leaving must still work if browser storage is unavailable.
    }

    clearValidationErrors();
    setShowExitConfirmation(false);
    router.push(`/books/${book.slug}`);
  }

  function requestExit() {
    if (!hasUnsavedChanges) {
      clearValidationErrors();
      router.push(`/books/${book.slug}`);
      return;
    }

    setDraftSaveError("");
    setShowExitConfirmation(true);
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
        quantity={quantity}
        dedication={dedication}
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
            onClick={(event) => {
              event.preventDefault();
              requestExit();
            }}
          >
            <Icon name="close" />
          </Link>
        </header>

        {draftLoadError ? (
          <p className={styles.errorText} role="alert">
            {draftLoadError}
          </p>
        ) : null}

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
        open={showExitConfirmation}
        onClose={() => {
          setShowExitConfirmation(false);
          setDraftSaveError("");
        }}
        title="Save your choices before leaving?"
        footer={
          <>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={leaveWithoutSaving}
            >
              Leave without saving
            </button>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={saveAndExit}
            >
              Save &amp; Exit
            </button>
          </>
        }
      >
        <p>
          Save your personalization choices in this browser before returning to
          the book page.
        </p>
        {draftSaveError ? (
          <p className={styles.errorText} role="alert">
            {draftSaveError}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
