const ALIGN_TO_JUSTIFY = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
};

const VALIGN_TO_ITEMS = {
  top: "flex-start",
  middle: "center",
  bottom: "flex-end",
};

const FONT_FALLBACKS = '"Palatino Linotype", Palatino, "Book Antiqua", serif';

function normalizeAlign(value) {
  return value === "centre" ? "center" : value;
}

export function validateRecipientName(value, nameField) {
  const name = value.trim();

  if (name.length < nameField.minLength) {
    return `Please enter at least ${nameField.minLength} characters.`;
  }

  if (name.length > nameField.maxLength) {
    return `Please enter no more than ${nameField.maxLength} characters.`;
  }

  let matchesPattern = false;
  try {
    matchesPattern = new RegExp(nameField.pattern).test(name);
  } catch {
    return "This name format is not supported.";
  }
  if (!matchesPattern) {
    return "Use letters only.";
  }

  return "";
}

export function normalizeRecipientName(value, nameField) {
  const name = value.trim();
  if (nameField.casing === "upper") return name.toUpperCase();
  if (nameField.casing === "lower") return name.toLowerCase();
  if (nameField.casing === "title") {
    return name.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
  }
  return name;
}

export function renderNameTokens(template, characters) {
  const namesById = Object.fromEntries(
    characters.map((character) => [character.id, character.name]),
  );

  return template.replace(/\{\{([a-z][a-z0-9_-]*)\.name\}\}/g, (token, characterId) => {
    return namesById[characterId] ?? token;
  });
}

export function getCanvasSize(canvas) {
  if (!canvas?.widthPt) {
    throw new Error("Book canvas needs a widthPt value.");
  }

  const widthPt = canvas.widthPt;
  const heightPt =
    canvas.heightPt ??
    (canvas.widthPx && canvas.heightPx
      ? widthPt * (canvas.heightPx / canvas.widthPx)
      : null);

  if (!heightPt) {
    throw new Error("Book canvas needs heightPt, or widthPx and heightPx.");
  }

  return {
    ...canvas,
    widthPt,
    heightPt,
  };
}

export function getDesignToPixelTransform(canvas, pixelWidth, pixelHeight) {
  const { widthPt, heightPt } = getCanvasSize(canvas);
  const scale = Math.min(pixelWidth / widthPt, pixelHeight / heightPt);

  return {
    scale,
    offsetX: (pixelWidth - widthPt * scale) / 2,
    offsetY: (pixelHeight - heightPt * scale) / 2,
  };
}

export function boxPtToPixels(boxPt, transform) {
  return {
    x: transform.offsetX + boxPt.x * transform.scale,
    y: transform.offsetY + boxPt.y * transform.scale,
    w: boxPt.w * transform.scale,
    h: boxPt.h * transform.scale,
  };
}

export function getPageTextLayout(book, page) {
  const pageLayout = book.pages.find(
    (entry) => entry.number === page.artwork || entry.id === page.id,
  );
  const fontFamilies = new Map(
    book.fonts.map((font) => [font.id, font.family]),
  );
  const canvas = getCanvasSize(book.canvas);
  const placements = (pageLayout?.lines ?? []).map((line) => {
    const fontFamily = fontFamilies.get(line.fontId);
    if (!fontFamily) {
      throw new Error(`Book "${book.slug}" is missing font "${line.fontId}".`);
    }
    return {
      ...line,
      align: normalizeAlign(line.align),
      fontFamily,
    };
  });

  return {
    canvas,
    placements,
  };
}

export function getPlacementBox(placement, canvas) {
  const { widthPt, heightPt } = getCanvasSize(canvas);
  const boxPt = placement.boxPt;

  return {
    x: (boxPt.x / widthPt) * 100,
    y: (boxPt.y / heightPt) * 100,
    w: (boxPt.w / widthPt) * 100,
    h: (boxPt.h / heightPt) * 100,
  };
}

export function getPlacementText(placement, characters) {
  return renderNameTokens(placement.template, characters);
}

export function getPlacementStyle(placement, canvas) {
  const { widthPt } = getCanvasSize(canvas);
  const box = getPlacementBox(placement, canvas);

  return {
    left: `${box.x}%`,
    top: `${box.y}%`,
    width: `${box.w}%`,
    height: `${box.h}%`,
    justifyContent: ALIGN_TO_JUSTIFY[placement.align] ?? "flex-start",
    alignItems: VALIGN_TO_ITEMS[placement.valign] ?? "center",
    textAlign: placement.align,
    color: placement.color,
    fontFamily: `var(--font-book, "${placement.fontFamily}"), "${placement.fontFamily}", ${FONT_FALLBACKS}`,
    fontSize: `${(placement.sizePt / widthPt) * 100}cqw`,
    lineHeight: placement.lineHeightPt / placement.sizePt,
  };
}

export function splitTextIntoBlocks(value, blockCount) {
  const text = String(value ?? "").trim();
  const count = Math.max(1, Math.floor(Number(blockCount) || 1));

  if (!text) {
    return Array(count).fill("");
  }

  const words = text.split(/\s+/);
  const blocks = [];
  let wordIndex = 0;

  for (let i = 0; i < count; i += 1) {
    const remainingWords = words.length - wordIndex;
    const remainingBlocks = count - i;
    const wordsInBlock = Math.ceil(remainingWords / remainingBlocks);

    blocks.push(words.slice(wordIndex, wordIndex + wordsInBlock).join(" "));
    wordIndex += wordsInBlock;
  }

  return blocks;
}

export function getVariantKey(book, selection) {
  if (book.variants && book.choices) {
    const selectedChoices = selection.appearanceChoices ?? selection;
    const codes = book.variants.keyOrder.map((choiceId) => {
      const selectedId = selectedChoices[choiceId];
      const option = book.choices[choiceId]?.options.find(
        (item) => item.id === selectedId,
      );
      if (!option) {
        throw new Error(`Unknown "${choiceId}" appearance selection for "${book.slug}".`);
      }
      return option.code;
    });
    return codes.join(book.variants.separator);
  }

  const character = book.characters[0];
  const skinTone = character.skinTones.find((option) => option.id === selection.skinTone);
  const hairColour = character.hairColours.find((option) => option.id === selection.hairColour);
  const hairStyle = character.hairStyles.find((option) => option.id === selection.hairStyle);

  if (!skinTone || !hairColour || !hairStyle) {
    throw new Error(`Unknown character appearance selection for "${book.slug}".`);
  }

  return `${hairStyle.code}_${skinTone.code}_${hairColour.code}`;
}

export function getBookArtworkPath(book, selection, fileName) {
  const variant = getVariantKey(book, selection);
  const variantFolder = book.artwork.variantFolder.replaceAll("{variant}", variant);

  return `${book.artwork.root}/${variantFolder}/${fileName}`;
}

export function getPageArtworkPath(book, selection, page) {
  const fileName = book.artwork.pageFile.replace("{page}", String(page.artwork));
  return getBookArtworkPath(book, selection, fileName);
}

export function getCharacterPortraitPath(book, selection) {
  const variant = getVariantKey(book, selection);
  if (book.artwork.portraitFile.startsWith("/")) {
    return book.artwork.portraitFile.replaceAll("{variant}", variant);
  }
  const fileName = book.artwork.portraitFile.replace("{variant}", variant);
  return getBookArtworkPath(book, selection, fileName);
}
