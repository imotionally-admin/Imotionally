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
    (value.bookVersion === undefined ||
      (Number.isSafeInteger(value.bookVersion) && value.bookVersion > 0)) &&
    (value.contentHash === undefined ||
      (typeof value.contentHash === "string" &&
        /^[a-f0-9]{64}$/i.test(value.contentHash))) &&
    typeof value.format === "string" &&
    value.format.length > 0 &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity >= 1 &&
    value.quantity <= COMMERCE_CONFIG.maxQuantity &&
    typeof value.coverColor === "string" &&
    value.coverColor.length > 0 &&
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
        typeof character.gender === "string" &&
        (character.appearanceChoices === undefined ||
          (character.appearanceChoices &&
            typeof character.appearanceChoices === "object" &&
            !Array.isArray(character.appearanceChoices) &&
            Object.values(character.appearanceChoices).every(
              (choice) => typeof choice === "string",
            ))),
    )
  );
}
