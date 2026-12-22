import { BOOK_FORMATS, COVER_COLORS } from "../data/bookOptions";
import { COMMERCE_CONFIG } from "../data/commerce";

export function isCartLine(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const personalization = value.personalization;

  return (
    typeof value.lineId === "string" &&
    value.lineId.length > 0 &&
    value.lineId.length <= 120 &&
    typeof value.bookId === "string" &&
    value.bookId.length > 0 &&
    typeof value.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) &&
    BOOK_FORMATS.some((format) => format.id === value.format) &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= COMMERCE_CONFIG.maxQuantity &&
    COVER_COLORS.some((color) => color.id === value.coverColor) &&
    personalization &&
    typeof personalization === "object" &&
    !Array.isArray(personalization) &&
    typeof personalization.dedication === "string" &&
    personalization.dedication.length <= 300 &&
    (personalization.sender === undefined ||
      (typeof personalization.sender === "string" &&
        personalization.sender.length <= 60)) &&
    typeof personalization.coverName === "string" &&
    personalization.coverName.length <= 80 &&
    typeof personalization.coverCharacterId === "string" &&
    Array.isArray(personalization.characters) &&
    personalization.characters.length <= 5 &&
    personalization.characters.every(
      (character) =>
        character &&
        typeof character.id === "string" &&
        typeof character.name === "string" &&
        character.name.length <= 80 &&
        typeof character.skinTone === "string" &&
        typeof character.hairColour === "string" &&
        typeof character.hairStyle === "string" &&
        typeof character.gender === "string",
    )
  );
}
