import { getBookManifest } from "@/lib/books/repository";
import { BOOK_FORMATS, COVER_COLORS } from "@/lib/data/bookOptions";
import { isCartLine } from "@/lib/cart/cartLine";
import { calculateLinePricing } from "@/lib/cart/pricing";
import { calculateCheckoutTotals } from "./pricing";

const GENDER_VALUES = {
  child: ["boy", "girl"],
  adult: ["male", "female"],
};

function validatePersonalization(line, book) {
  const { personalization } = line;
  if (personalization.characters.length !== book.characters.length) {
    throw new Error("Complete the personalization for every character.");
  }
  if (!personalization.dedication.trim()) {
    throw new Error("Add a dedication message before checkout.");
  }

  const expectedCharacters = new Map(
    book.characters.map((character) => [character.id, character]),
  );
  const sanitizedCharacters = personalization.characters.map((item) => {
    const character = expectedCharacters.get(item.id);
    if (!character) throw new Error("Personalization character is invalid.");

    const nameError = !item.name.trim()
      ? "Add a name for each character."
      : item.name.trim().length < character.nameField.minLength ||
          item.name.trim().length > character.nameField.maxLength ||
          !/^[A-Za-z]+$/.test(item.name.trim())
        ? "A character name is no longer valid."
        : "";
    if (nameError) throw new Error(nameError);

    const skinTone = character.skinTones.find(
      (option) => option.id === item.skinTone,
    );
    const hairColour = character.hairColours.find(
      (option) => option.id === item.hairColour,
    );
    const hairStyle = character.hairStyles.find(
      (option) => option.id === item.hairStyle,
    );
    if (!skinTone || !hairColour || !hairStyle) {
      throw new Error("A character appearance option is no longer available.");
    }

    const genderValues = GENDER_VALUES[character.genderLabelStyle] ?? [];
    if (
      (character.gender === "none" && item.gender !== "") ||
      (character.gender !== "none" &&
        !genderValues.includes(item.gender)) ||
      (character.gender !== "both" &&
        character.gender !== "none" &&
        item.gender !== character.gender)
    ) {
      throw new Error("A character option is no longer available.");
    }

    return {
      id: item.id,
      name: item.name.trim(),
      skinTone: skinTone.id,
      skinToneLabel: skinTone.label,
      hairColour: hairColour.id,
      hairColourLabel: hairColour.label,
      hairStyle: hairStyle.id,
      hairStyleLabel: hairStyle.label,
      gender: item.gender,
    };
  });
  const coverCharacter = sanitizedCharacters.find(
    (character) => character.id === personalization.coverCharacterId,
  );
  if (!coverCharacter || coverCharacter.name !== personalization.coverName) {
    throw new Error("The cover name doesn’t match the selected character.");
  }

  return {
    characters: sanitizedCharacters,
    dedication: personalization.dedication.trim(),
    sender: personalization.sender?.trim() ?? "",
    coverName: coverCharacter.name,
    coverCharacterId: coverCharacter.id,
  };
}

export function createOrderQuote(lines, shippingMethod, config) {
  if (shippingMethod !== config.shippingMethod.id) {
    throw new Error("Select an available shipping method.");
  }

  const items = lines.map((line) => {
    if (!isCartLine(line)) throw new Error("A cart item is invalid.");
    const book = getBookManifest(line.slug);
    if (!book?.published || book.id !== line.bookId) {
      throw new Error("A book in your cart is no longer available.");
    }
    const format = BOOK_FORMATS.find((item) => item.id === line.format);
    if (!format) throw new Error("A selected book format is no longer available.");
    const colorIsAvailable = COVER_COLORS.some(
      (option) => option.id === line.coverColor,
    );
    if (!colorIsAvailable) {
      throw new Error("A selected cover colour is no longer available.");
    }

    const personalization = validatePersonalization(line, book);
    const linePricing = calculateLinePricing(format.price, line.quantity);

    return {
      line: {
        lineId: line.lineId,
        bookId: book.id,
        slug: book.slug,
        format: format.id,
        quantity: line.quantity,
        coverColor: line.coverColor,
        personalization,
      },
      title: book.title,
      formatLabel: format.label,
      unitPricePaise: format.price,
      subtotalPaise: linePricing.subtotalPaise,
      discountPaise: linePricing.discountPaise,
      totalPaise: linePricing.totalPaise,
    };
  });
  const bookTotalPaise = items.reduce(
    (total, item) => total + item.totalPaise,
    0,
  );
  if (!Number.isSafeInteger(bookTotalPaise)) {
    throw new RangeError("Order total exceeds the supported amount.");
  }

  return {
    items,
    subtotalPaise: items.reduce((total, item) => total + item.subtotalPaise, 0),
    discountPaise: items.reduce((total, item) => total + item.discountPaise, 0),
    totals: calculateCheckoutTotals(bookTotalPaise, config),
  };
}
