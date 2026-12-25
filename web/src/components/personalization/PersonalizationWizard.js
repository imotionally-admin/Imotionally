"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { savePersonalizationStory } from "@/lib/account/data";
import {
  normalizeRecipientName,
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
import { COMMERCE_CONFIG } from "@/lib/data/commerce";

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
        appearanceChoices: Object.fromEntries(
          item.choices.map(({ id }) => [id, ""]),
        ),
        gender: "",
      },
    ]),
  );
}

function normalizeCharacterDetails(character, details) {
  const appearanceChoices =
    details.appearanceChoices ??
    Object.fromEntries(
      character.choices.map(({ id }) => [id, details[id] ?? ""]),
    );
  return { ...details, appearanceChoices };
}

function isValidPersonalizationDraft(draft, book) {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return false;
  if (!book.coverColors.some((option) => option.id === draft.coverColorId)) {
    return false;
  }
  if (!book.formats.some((option) => option.id === draft.bookFormatId)) {
    return false;
  }
  if (!book.characters.some((item) => item.id === draft.coverCharacterId)) {
    return false;
  }
  if (
    typeof draft.dedication !== "string" ||
    draft.dedication.length > 300 ||
    (draft.sender !== undefined &&
      (typeof draft.sender !== "string" || draft.sender.length > 60)) ||
    (draft.quantity !== undefined &&
      (!Number.isSafeInteger(draft.quantity) ||
        draft.quantity < 1 ||
        draft.quantity > COMMERCE_CONFIG.maxQuantity)) ||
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

    const normalizedDetails = normalizeCharacterDetails(character, details);
    return (
      typeof details.name === "string" &&
      character.choices.every(({ id, options }) =>
        typeof normalizedDetails.appearanceChoices[id] === "string" &&
        (!normalizedDetails.appearanceChoices[id] ||
          options.some((option) => option.id === normalizedDetails.appearanceChoices[id])),
      ) &&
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
  const cart = useCart();
  const auth = useAuth();
  const cartHydrated = cart.hydrated;
  const getCartLine = cart.getLine;
  const toast = useToast();
  const character = book.characters[0];
  const draftStorageKey = `imotionally:personalization-draft:${book.slug}`;
  const editLineId = searchParams.get("editLine");
  const requestedStep = searchParams.get("step");
  const requestedFormatId = searchParams.get("format");
  const requestedQuantity = Number(searchParams.get("quantity"));
  const initialFormatId = book.formats.some(
    (option) => option.id === requestedFormatId,
  )
    ? requestedFormatId
    : book.formats.find((option) => option.id === "soft-cover")?.id ??
      book.formats[0].id;
  const initialQuantity =
    Number.isSafeInteger(requestedQuantity) &&
    requestedQuantity > 0 &&
    requestedQuantity <= COMMERCE_CONFIG.maxQuantity
      ? requestedQuantity
      : 1;
  const [step, setStep] = useState(0);
  const [coverColorId, setCoverColorId] = useState(
    () =>
      book.coverColors.find((option) => option.color === book.cover.color)?.id ??
      book.coverColors[0].id,
  );
  const [bookFormatId, setBookFormatId] = useState(initialFormatId);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [coverCharacterId, setCoverCharacterId] = useState(character.id);
  const [characterDetails, setCharacterDetails] = useState(() =>
    createCharacterDetails(book),
  );
  const [openCharacterIndex, setOpenCharacterIndex] = useState(null);
  const [dedication, setDedication] = useState("");
  const [sender, setSender] = useState("");
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [showDedicationError, setShowDedicationError] = useState(false);
  const [savedDraftSignature, setSavedDraftSignature] = useState(null);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState("");
  const [draftLoadError, setDraftLoadError] = useState("");
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const initialDraftSignatureRef = useRef(null);

  if (initialDraftSignatureRef.current === null) {
    initialDraftSignatureRef.current = JSON.stringify({
      coverColorId,
      bookFormatId,
      quantity,
      coverCharacterId,
      characterDetails,
      dedication,
      sender,
    });
  }

  // Restore browser-only draft data after hydration; the server render uses defaults.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (editLineId) {
      if (!cartHydrated) return;
      const line = getCartLine(editLineId);
      if (!line) {
        setDraftLoadError(
          "This personalized book is no longer in your cart. Start a new personalization to continue.",
        );
        setSavedDraftSignature(initialDraftSignatureRef.current);
        return;
      }

      const restoredDetails = createCharacterDetails(book);
      line.personalization.characters.forEach((item) => {
        if (restoredDetails[item.id]) {
          restoredDetails[item.id] = {
            name: item.name,
            appearanceChoices: {
              ...restoredDetails[item.id].appearanceChoices,
              ...(item.appearanceChoices ?? {
                skinTone: item.skinTone,
                hairColour: item.hairColour,
                hairStyle: item.hairStyle,
              }),
            },
            gender: item.gender,
          };
        }
      });
      const restoredDraft = {
        coverColorId: line.coverColor,
        bookFormatId: line.format,
        quantity: line.quantity,
        coverCharacterId:
          line.personalization.coverCharacterId ?? character.id,
        characterDetails: restoredDetails,
        dedication: line.personalization.dedication,
        sender: line.personalization.sender ?? "",
      };

      if (!isValidPersonalizationDraft(restoredDraft, book)) {
        setDraftLoadError(
          "Saved cart choices no longer match this book. Start a new personalization to continue.",
        );
        setSavedDraftSignature(initialDraftSignatureRef.current);
        return;
      }

      setCoverColorId(restoredDraft.coverColorId);
      setBookFormatId(restoredDraft.bookFormatId);
      setQuantity(restoredDraft.quantity);
      setCoverCharacterId(restoredDraft.coverCharacterId);
      setCharacterDetails(restoredDraft.characterDetails);
      setDedication(restoredDraft.dedication);
      setSender(restoredDraft.sender);
      setSavedDraftSignature(JSON.stringify(restoredDraft));
      setStep(
        requestedStep === "review" ? 2 : requestedStep === "cover" ? 1 : 0,
      );
      return;
    }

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
    setCharacterDetails(
      Object.fromEntries(
        book.characters.map((item) => [
          item.id,
          normalizeCharacterDetails(
            item,
            draft.characterDetails[item.id],
          ),
        ]),
      ),
    );
    setDedication(draft.dedication);
    setSender(draft.sender ?? "");
    setSavedDraftSignature(
      JSON.stringify({
        ...draft,
        quantity: draft.quantity ?? initialQuantity,
        sender: draft.sender ?? "",
      }),
    );
  }, [
    book,
    draftStorageKey,
    initialQuantity,
    editLineId,
    requestedStep,
    cartHydrated,
    getCartLine,
    character.id,
  ]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const primaryCharacterDetails = characterDetails[character.id];
  const selectedCoverColor =
    book.coverColors.find((option) => option.id === coverColorId) ??
    book.coverColors[0];
  const selectedBookFormat =
    book.formats.find((option) => option.id === bookFormatId) ??
    book.formats[0];
  const coverCharacter =
    book.characters.find((item) => item.id === coverCharacterId) ?? character;
  const coverCharacterDetails = characterDetails[coverCharacter.id];
  const coverCharacterName =
    normalizeRecipientName(
      coverCharacterDetails.name,
      coverCharacter.nameField,
    ) || "Your name";
  const availableCoverCharacters = book.characters;
  const coverTitleTemplate = book.titleTemplate.replace(
    /\{\{[a-z][a-z0-9_-]*\.name\}\}/,
    `{{${coverCharacter.id}.name}}`,
  );
  const coverTitle = renderNameTokens(
    coverTitleTemplate,
    availableCoverCharacters.map((item) => ({
      id: item.id,
      name:
        normalizeRecipientName(
          characterDetails[item.id].name,
          item.nameField,
        ) || "Your name",
    })),
  );
  const name = normalizeRecipientName(
    primaryCharacterDetails.name,
    character.nameField,
  );
  const selection = {
    appearanceChoices: primaryCharacterDetails.appearanceChoices,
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
    sender,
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
          item.choices.some(
            ({ id }) => !details.appearanceChoices[id],
          )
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

  async function saveAndExit() {
    if (editLineId) {
      try {
        cart.addLine(createCartLine(editLineId));
      } catch (error) {
        setDraftSaveError(
          error instanceof Error
            ? error.message
            : "Your changes could not be saved to the cart.",
        );
        return;
      }

      clearValidationErrors();
      setShowExitConfirmation(false);
      toast.success("Your changes have been saved to the cart.");
      router.push("/cart");
      return;
    }

    try {
      window.localStorage.setItem(draftStorageKey, currentDraftSignature);
    } catch {
      setDraftSaveError(
        "Your choices could not be saved in this browser. Try again or leave without saving.",
      );
      return;
    }

    if (auth.user && !auth.user.isAnonymous) {
      try {
        await savePersonalizationStory(
          auth.user.uid,
          book.slug,
          currentDraft,
        );
      } catch {
        setDraftSaveError(
          "Your choices are saved in this browser, but could not be synced to your account. Please try again.",
        );
        return;
      }
    }

    clearValidationErrors();
    setSavedDraftSignature(currentDraftSignature);
    setDraftSaveError("");
    setShowExitConfirmation(false);
    router.push(`/books/${book.slug}`);
  }

  function leaveWithoutSaving() {
    if (editLineId) {
      clearValidationErrors();
      setShowExitConfirmation(false);
      router.push("/cart");
      return;
    }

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
      router.push(editLineId ? "/cart" : `/books/${book.slug}`);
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
        characters: book.characters.map((item) => ({
          id: item.id,
          name: normalizeRecipientName(
            characterDetails[item.id].name,
            item.nameField,
          ),
          appearanceChoices: characterDetails[item.id].appearanceChoices,
        })),
        coverCharacterId,
        coverColorId,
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

  function createCartLine(lineId) {
    const characters = book.characters.map((item) => {
      const details = characterDetails[item.id];
      return {
        id: item.id,
        name: normalizeRecipientName(details.name, item.nameField),
        appearanceChoices: { ...details.appearanceChoices },
        appearanceChoiceLabels: Object.fromEntries(
          item.choices.map(({ id, options }) => [
            id,
            options.find(
              (option) => option.id === details.appearanceChoices[id],
            )?.label ?? "",
          ]),
        ),
        skinTone: details.appearanceChoices.skinTone ?? "",
        hairColour: details.appearanceChoices.hairColour ?? "",
        hairStyle: details.appearanceChoices.hairStyle ?? "",
        skinToneLabel: details.appearanceChoices.skinTone
          ? item.choices
              .find(({ id }) => id === "skinTone")
              ?.options.find(
                (option) => option.id === details.appearanceChoices.skinTone,
              )?.label ?? ""
          : "",
        hairColourLabel: details.appearanceChoices.hairColour
          ? item.choices
              .find(({ id }) => id === "hairColour")
              ?.options.find(
                (option) => option.id === details.appearanceChoices.hairColour,
              )?.label ?? ""
          : "",
        hairStyleLabel: details.appearanceChoices.hairStyle
          ? item.choices
              .find(({ id }) => id === "hairStyle")
              ?.options.find(
                (option) => option.id === details.appearanceChoices.hairStyle,
              )?.label ?? ""
          : "",
        gender: details.gender,
      };
    });

    return {
      lineId,
      bookId: book.id,
      slug: book.slug,
      bookVersion: book.build.version,
      contentHash: book.build.contentHash,
      format: bookFormatId,
      quantity,
      coverColor: coverColorId,
      personalization: {
        characters,
        dedication: dedication.trim(),
        sender: sender.trim(),
        coverName: normalizeRecipientName(
          coverCharacterDetails.name,
          coverCharacter.nameField,
        ),
        coverCharacterId,
      },
    };
  }

  function addToCart() {
    setIsAddingToCart(true);
    try {
      const lineId = editLineId ?? window.crypto.randomUUID();
      const nextDraft = currentDraftSignature;
      window.localStorage.setItem(draftStorageKey, nextDraft);
      cart.addLine(createCartLine(lineId));
      if (auth.user && !auth.user.isAnonymous) {
        savePersonalizationStory(auth.user.uid, book.slug, currentDraft).catch(
          () =>
            toast.error(
              "Your book is in the cart, but its saved-story copy could not sync to your account.",
            ),
        );
      }
      setSavedDraftSignature(nextDraft);
      setDraftSaveError("");
      toast.success(
        editLineId ? "Your cart item has been updated." : "Added to your cart.",
      );
      router.push("/cart");
    } catch (error) {
      setDraftSaveError(
        error instanceof Error
          ? error.message
          : "Your personalized book could not be added to the cart.",
      );
    } finally {
      setIsAddingToCart(false);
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
          bookFormats={book.formats}
          coverColors={book.coverColors}
          coverImage={book.coverImage}
          availableCoverCharacters={availableCoverCharacters}
          characterDetails={characterDetails}
          coverCharacterId={coverCharacterId}
          setCoverCharacterId={setCoverCharacterId}
          coverTitle={coverTitle}
          name={name}
          dedication={dedication}
          setDedication={setDedication}
          sender={sender}
          setSender={setSender}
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
        sender={sender}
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
            <h1>{editLineId ? "Edit your book" : `Personalize ${book.title}`}</h1>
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
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={isAddingToCart}
                  aria-busy={isAddingToCart}
                  onClick={addToCart}
                >
                  <Icon name="cart" size="sm" />
                  {isAddingToCart
                    ? "Adding…"
                    : editLineId
                      ? "Update cart"
                      : "Add to cart"}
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
        title={
          editLineId
            ? "Save your cart changes before leaving?"
            : "Save your choices before leaving?"
        }
        footer={
          <>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={leaveWithoutSaving}
            >
              {editLineId ? "Discard edits" : "Leave without saving"}
            </button>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={saveAndExit}
            >
              {editLineId ? "Save to cart" : "Save & Exit"}
            </button>
          </>
        }
      >
        <p>
          {editLineId
            ? "Your existing cart item will stay unchanged unless you save these edits."
            : "Save your personalization choices in this browser before returning to the book page."}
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
