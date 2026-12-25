import "server-only";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { jsPDF } from "jspdf";
import { z } from "zod";
import { getBookManifest } from "@/lib/books/repository";
import {
  getVariantKey,
  normalizeRecipientName,
  renderNameTokens,
  validateRecipientName,
} from "./render";

const requestSchema = z.object({
  bookVersion: z.number().int().positive(),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/i),
  characters: z.array(z.object({
    id: z.string().min(1).max(80),
    name: z.string().max(80),
    appearanceChoices: z.record(z.string(), z.string()),
  }).strict()).min(1).max(5),
  coverCharacterId: z.string().min(1).max(80),
  coverColorId: z.string().min(1).max(80),
  dedication: z.string().max(300),
  sender: z.string().max(60),
}).strict();

const PRIVATE_ASSET_ROOT = path.resolve(process.cwd(), "private-assets");
const PUBLIC_ASSET_ROOT = path.resolve(process.cwd(), "public", "books");
const PUBLIC_BOOK_ROOT = path.resolve(process.cwd(), "public");

function fillPattern(pattern, values) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    pattern,
  );
}

async function readSaraPublicAsset(relative) {
  return readContainedFile(PUBLIC_BOOK_ROOT, relative);
}

async function readContainedFile(root, relative) {
  if (
    typeof relative !== "string" ||
    !relative ||
    path.isAbsolute(relative) ||
    relative.split(/[\\/]+/).includes("..")
  ) {
    throw new Error("A book asset path is invalid.");
  }
  const actualRoot = await realpath(root);
  const actualFile = await realpath(path.resolve(root, relative));
  if (!actualFile.startsWith(`${actualRoot}${path.sep}`)) {
    throw new Error("A book asset is outside its configured folder.");
  }
  return readFile(actualFile);
}

function addFont(pdf, font, bytes) {
  const extension = path.extname(font.print).toLowerCase();
  if (![".ttf", ".otf"].includes(extension)) return;
  const fileName = `${font.id}${extension}`;
  pdf.addFileToVFS(fileName, bytes.toString("base64"));
  pdf.addFont(fileName, font.family, "normal");
}

function wrapText(pdf, text, width) {
  return String(text)
    .split("\n")
    .flatMap((paragraph) =>
      paragraph ? pdf.splitTextToSize(paragraph, width) : [""],
    );
}

function addTextLines(pdf, page, characters) {
  const fontMap = new Map(
    page.fonts.map((font) => [font.id, font.family]),
  );

  for (const line of page.lines) {
    const fontFamily = fontMap.get(line.fontId);
    if (!fontFamily) throw new Error(`Book page references unknown font "${line.fontId}".`);
    const text = renderNameTokens(line.template, characters);
    pdf.setFont(
      pdf.getFontList()[fontFamily] ? fontFamily : "times",
      "normal",
    );
    pdf.setFontSize(line.sizePt);
    pdf.setTextColor(line.color);
    pdf.setLineHeightFactor(line.lineHeightPt / line.sizePt);
    const lines = wrapText(pdf, text, line.boxPt.w);
    const blockHeight = lines.length * line.lineHeightPt;
    if (blockHeight > line.boxPt.h + line.lineHeightPt) {
      throw new Error(`Personalized text does not fit in "${line.id}".`);
    }
    const y =
      line.valign === "bottom"
        ? line.boxPt.y + line.boxPt.h
        : line.valign === "middle"
          ? line.boxPt.y + (line.boxPt.h + blockHeight) / 2
          : line.boxPt.y + line.sizePt;
    const x =
      line.align === "center"
        ? line.boxPt.x + line.boxPt.w / 2
        : line.align === "right"
          ? line.boxPt.x + line.boxPt.w
          : line.boxPt.x;
    pdf.text(lines, x, y, {
      align: line.align,
      baseline: line.valign === "top" ? "top" : "bottom",
    });
  }
}

function addPersonalizedCover(pdf, book, canvas, title, portrait, color) {
  const [red, green, blue] = color
    .slice(1)
    .match(/.{2}/g)
    .map((part) => Number.parseInt(part, 16));
  pdf.setFillColor(red, green, blue);
  pdf.rect(0, 0, canvas.widthPt, canvas.heightPt, "F");
  pdf.setTextColor("#28151f");
  const titleFont = book.fonts[0]?.family;
  pdf.setFont(
    titleFont && pdf.getFontList()[titleFont] ? titleFont : "helvetica",
    "normal",
  );
  pdf.setFontSize(28);
  const titleLines = wrapText(pdf, title, canvas.widthPt * 0.78);
  pdf.text(titleLines, canvas.widthPt / 2, canvas.heightPt * 0.1, {
    align: "center",
    baseline: "top",
  });
  const portraitSize = Math.min(canvas.widthPt * 0.38, canvas.heightPt * 0.61);
  pdf.addImage(
    portrait,
    "JPEG",
    (canvas.widthPt - portraitSize) / 2,
    canvas.heightPt * 0.3,
    portraitSize,
    portraitSize,
  );
  pdf.setFontSize(12);
  pdf.text("A story made especially for you", canvas.widthPt / 2, canvas.heightPt * 0.96, {
    align: "center",
  });
}

function addDedication(pdf, canvas, dedication, sender) {
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, canvas.widthPt, canvas.heightPt, "F");
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(18);
  const lines = wrapText(pdf, dedication, canvas.widthPt * 0.76);
  const lineHeight = 24;
  const startY = (canvas.heightPt - lines.length * lineHeight) / 2;
  pdf.text(lines, canvas.widthPt / 2, startY, {
    align: "center",
    baseline: "top",
  });
  if (sender) {
    pdf.setFontSize(14);
    pdf.text(`From ${sender}`, canvas.widthPt / 2, canvas.heightPt * 0.88, {
      align: "center",
    });
  }
}

export async function createPersonalizedPdf(slug, input) {
  const parsed = requestSchema.parse(input);
  const book = getBookManifest(slug, parsed.bookVersion);
  if (!book?.published) throw new Error("This book version is no longer available.");
  if (book.build.contentHash !== parsed.contentHash) {
    throw new Error("This book version has changed. Refresh and try again.");
  }
  if (parsed.characters.length !== book.characters.length) {
    throw new Error("Personalization must include every character.");
  }

  const characters = parsed.characters.map((item) => {
    const character = book.characters.find((entry) => entry.id === item.id);
    if (!character) throw new Error("A personalized character is invalid.");
    const name = normalizeRecipientName(item.name, character.nameField);
    if (!name || validateRecipientName(name, character.nameField)) {
      throw new Error(`Enter a valid name for ${character.label}.`);
    }
    for (const choice of character.choices) {
      if (!choice.options.some((option) => option.id === item.appearanceChoices[choice.id])) {
        throw new Error(`A ${choice.label.toLowerCase()} selection is no longer available.`);
      }
    }
    return { ...item, name };
  });
  const coverCharacter = characters.find(
    (character) => character.id === parsed.coverCharacterId,
  );
  if (!coverCharacter) throw new Error("The selected cover character is invalid.");
  const coverColor = book.coverColors.find(
    (item) => item.id === parsed.coverColorId,
  );
  if (!coverColor) throw new Error("The selected cover colour is no longer available.");

  const primary = characters[0];
  const variant = getVariantKey(book, {
    appearanceChoices: primary.appearanceChoices,
  });
  const canvas = book.canvas;
  const pdf = new jsPDF({
    orientation: canvas.widthPt >= canvas.heightPt ? "landscape" : "portrait",
    unit: "pt",
    format: [canvas.widthPt, canvas.heightPt],
    compress: true,
  });

  for (const font of book.fonts) {
    if (font.print) {
      const bytes = await readContainedFile(
        PUBLIC_ASSET_ROOT,
        path.join(book.slug, `v${book.build.version}`, font.print),
      );
      addFont(pdf, font, bytes);
    }
  }

  const portraitPattern = book.portraitArt?.print;
  if (!portraitPattern) {
    throw new Error("This book is missing print-ready character artwork.");
  }
  let portrait;
  if (book.slug === "sara-and-the-little-fairy") {
    portrait = await readSaraPublicAsset(
      path.join("book", variant, `${variant}`, `${variant}.jpg`),
    );
  } else {
    const portraitPath = fillPattern(portraitPattern, { variant });
    portrait = await readContainedFile(
      PRIVATE_ASSET_ROOT,
      path.join(
        book.slug,
        `v${book.build.version}`,
        portraitPath.replace(/^art[\\/]+print[\\/]+/, ""),
      ),
    );
  }
  const titleTemplate = book.titleTemplate.replace(
    new RegExp(`\\{\\{${book.characters[0].id}\\.name\\}\\}`),
    `{{${coverCharacter.id}.name}}`,
  );
  const title = renderNameTokens(titleTemplate, characters);
  addPersonalizedCover(pdf, book, canvas, title, portrait, coverColor.color);

  if (parsed.dedication.trim()) {
    pdf.addPage([canvas.widthPt, canvas.heightPt]);
    addDedication(pdf, canvas, parsed.dedication.trim(), parsed.sender.trim());
  }

  for (const page of book.pages) {
    pdf.addPage([canvas.widthPt, canvas.heightPt]);
    let artwork;
    if (book.slug === "sara-and-the-little-fairy") {
      artwork = await readSaraPublicAsset(
        path.join("book", variant, `${variant}`, `${page.number}.jpg`),
      );
    } else {
      const printPath = fillPattern(page.printArt, {
        variant,
        page: page.number,
      });
      artwork = await readContainedFile(
        PRIVATE_ASSET_ROOT,
        path.join(
          book.slug,
          `v${book.build.version}`,
          printPath.replace(/^art[\\/]+print[\\/]+/, ""),
        ),
      );
    }
    pdf.addImage(artwork, "JPEG", 0, 0, canvas.widthPt, canvas.heightPt);
    addTextLines(pdf, { ...page, fonts: book.fonts }, characters);
  }

  const output = pdf.output("arraybuffer");
  return new Uint8Array(output);
}
