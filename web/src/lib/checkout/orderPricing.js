import { getBookManifest } from "@/lib/books/repository";
import { isCartLine } from "@/lib/cart/cartLine";
import { calculateLinePricing } from "@/lib/cart/pricing";
import {
  normalizeRecipientName,
  validateRecipientName,
} from "@/lib/personalization/render";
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

    const name = normalizeRecipientName(item.name, character.nameField);
    const nameError = !name
      ? "Add a name for each character."
      : validateRecipientName(name, character.nameField)
        ? "A character name is no longer valid."
        : "";
    if (nameError) throw new Error(nameError);

    const appearanceChoices =
      item.appearanceChoices ?? {
        skinTone: item.skinTone,
        hairColour: item.hairColour,
        hairStyle: item.hairStyle,
      };
    const labels = {};
    for (const choice of character.choices) {
      const selectedId = appearanceChoices[choice.id];
      const option = choice.options.find((item) => item.id === selectedId);
      if (!option) {
        throw new Error("A character appearance option is no longer available.");
      }
      labels[choice.id] = option.label;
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
      name,
      appearanceChoices: Object.fromEntries(
        character.choices.map(({ id }) => [id, appearanceChoices[id]]),
      ),
      appearanceChoiceLabels: labels,
      skinTone: appearanceChoices.skinTone ?? "",
      skinToneLabel: labels.skinTone ?? "",
      hairColour: appearanceChoices.hairColour ?? "",
      hairColourLabel: labels.hairColour ?? "",
      hairStyle: appearanceChoices.hairStyle ?? "",
      hairStyleLabel: labels.hairStyle ?? "",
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
    const format = book.formats.find((item) => item.id === line.format);
    if (!format) throw new Error("A selected book format is no longer available.");
    const colorIsAvailable = book.coverColors.some(
      (option) => option.id === line.coverColor,
    );
    if (!colorIsAvailable) {
      throw new Error("A selected cover colour is no longer available.");
    }
    if (
      line.bookVersion !== book.build.version ||
      line.contentHash !== book.build.contentHash
    ) {
      throw new Error("This book has changed. Review its personalization before checkout.");
    }

    const personalization = validatePersonalization(line, book);
    const linePricing = calculateLinePricing(format.price, line.quantity);

    return {
      line: {
        lineId: line.lineId,
        bookId: book.id,
        slug: book.slug,
        bookVersion: book.build.version,
        contentHash: book.build.contentHash,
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
