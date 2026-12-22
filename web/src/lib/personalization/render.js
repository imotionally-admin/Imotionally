const DEFAULT_LINE_STYLE = {
  fontFamily: "Book Antiqua",
  sizePt: 18,
  lineHeightPt: 22,
  color: "#000000",
  align: "left",
  valign: "middle",
};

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

  if (!/^[A-Za-z]+$/.test(name)) {
    return "Use letters only.";
  }

  return "";
}

export function renderNameTokens(template, characters) {
  const namesById = Object.fromEntries(
    characters.map((character) => [character.id, character.name]),
  );

  return template.replace(/\{\{(c\d+)\.name\}\}/g, (token, characterId) => {
    return namesById[characterId] ?? token;
  });
}

export function getTextPlacement(book) {
  if (!book?.textPlacement) {
    throw new Error(`Book "${book?.slug ?? "unknown"}" is missing textPlacement.`);
  }

  return book.textPlacement;
}

export function getCanvasSize(canvas) {
  if (!canvas?.widthPt) {
    throw new Error("textPlacement canvas needs a widthPt value.");
  }

  const widthPt = canvas.widthPt;
  const heightPt =
    canvas.heightPt ??
    (canvas.widthPx && canvas.heightPx
      ? widthPt * (canvas.heightPx / canvas.widthPx)
      : null);

  if (!heightPt) {
    throw new Error("textPlacement canvas needs heightPt, or widthPx and heightPx.");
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

function getBoxPt(placement, canvas) {
  if (placement.boxPt) {
    return placement.boxPt;
  }

  if (placement.boxPx && canvas.widthPx && canvas.heightPx) {
    return {
      x: (placement.boxPx.x / canvas.widthPx) * canvas.widthPt,
      y: (placement.boxPx.y / canvas.heightPx) * canvas.heightPt,
      w: (placement.boxPx.w / canvas.widthPx) * canvas.widthPt,
      h: (placement.boxPx.h / canvas.heightPx) * canvas.heightPt,
    };
  }

  throw new Error(`Placement "${placement.id}" needs a boxPt value.`);
}

export function getPageTextLayout(book, page) {
  const textPlacement = getTextPlacement(book);
  const pageLayout = textPlacement.pages.find(
    (entry) => entry.id === `page-${page.artwork}`,
  );
  const canvas = getCanvasSize(pageLayout?.canvas ?? textPlacement.canvas);
  const defaults = { ...DEFAULT_LINE_STYLE, ...textPlacement.defaults };
  const placements = (pageLayout?.lines ?? []).map((line) => {
    const merged = { ...defaults, ...line };

    return {
      ...merged,
      align: normalizeAlign(merged.align),
      boxPt: getBoxPt(merged, canvas),
    };
  });

  return {
    canvas,
    placements,
  };
}

export function getPlacementBox(placement, canvas) {
  const { widthPt, heightPt } = getCanvasSize(canvas);
  const boxPt = getBoxPt(placement, { ...canvas, widthPt, heightPt });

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
  const fileName = book.artwork.portraitFile.replace("{variant}", variant);
  return getBookArtworkPath(book, selection, fileName);
}
