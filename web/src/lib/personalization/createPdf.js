import { jsPDF } from "jspdf";
import {
  boxPtToPixels,
  getCanvasSize,
  getCharacterPortraitPath,
  getDesignToPixelTransform,
  getPageArtworkPath,
  getPageTextLayout,
  getPlacementText,
  getTextPlacement,
} from "./render";

const PDF_PX_PER_PT = 3;
const JPEG_QUALITY = 0.82;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load book artwork: ${src}`));
    image.src = src;
  });
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the PDF.");
  }

  return { canvas, context };
}

function wrapParagraph(context, text, maxWidth) {
  const lines = [];
  let line = "";

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) {
    lines.push(line);
  }

  return lines;
}

function wrapText(context, text, maxWidth) {
  return String(text)
    .split("\n")
    .flatMap((paragraph) => {
      const lines = wrapParagraph(context, paragraph, maxWidth);
      return lines.length ? lines : [""];
    });
}

function drawTextPanel(context, text, width, height) {
  const maxTextWidth = width * 0.76;
  let fontSize = Math.round(width * 0.03);
  const minFontSize = Math.round(width * 0.018);
  let lines;
  let lineHeight;
  let panelHeight;

  do {
    context.font = `600 ${fontSize}px Arial, sans-serif`;
    lines = wrapText(context, text, maxTextWidth);
    lineHeight = fontSize * 1.35;
    panelHeight = lines.length * lineHeight + fontSize * 1.6;
    if (panelHeight <= height * 0.84 || fontSize <= minFontSize) {
      break;
    }
    fontSize = Math.max(minFontSize, Math.floor(fontSize * 0.9));
  } while (true);

  const panelWidth = width * 0.84;
  const left = (width - panelWidth) / 2;
  const top = (height - panelHeight) / 2;
  context.fillStyle = "rgba(255, 255, 255, 0.82)";
  context.fillRect(left, top, panelWidth, panelHeight);
  context.fillStyle = "#28151f";
  context.textAlign = "center";
  context.textBaseline = "middle";

  lines.forEach((line, index) => {
    context.fillText(
      line,
      width / 2,
      top + fontSize * 0.8 + lineHeight * (index + 0.5),
      maxTextWidth,
    );
  });
}

function drawPageText(context, placements, characters, sourceCanvas) {
  const transform = getDesignToPixelTransform(
    sourceCanvas,
    context.canvas.width,
    context.canvas.height,
  );
  context.textBaseline = "top";

  placements.forEach((placement) => {
    const align = placement.align;
    const valign = placement.valign;
    const lineHeightRatio =
      (placement.lineHeightPt ?? placement.sizePt * 1.2) / placement.sizePt;
    const box = boxPtToPixels(placement.boxPt, transform);
    const fontSize = placement.sizePt * transform.scale;
    const text = getPlacementText(placement, characters);

    context.fillStyle = placement.color;
    context.textAlign = align;
    context.font = `${fontSize}px "${placement.fontFamily}", serif`;

    const lines = wrapText(context, text, box.w);
    const blockHeight = lines.length * fontSize * lineHeightRatio;
    const startY =
      valign === "bottom"
        ? box.y + box.h - blockHeight
        : valign === "middle"
          ? box.y + (box.h - blockHeight) / 2
          : box.y;
    const x =
      align === "center"
        ? box.x + box.w / 2
        : align === "right"
          ? box.x + box.w
          : box.x;

    lines.forEach((line, lineIndex) => {
      const y = startY + lineIndex * fontSize * lineHeightRatio;
      context.fillText(line, x, y);
    });
  });
}

function drawImageContain(context, image, x, y, maxWidth, maxHeight) {
  const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, x + (maxWidth - width) / 2, y + (maxHeight - height) / 2, width, height);
}

function createCoverCanvas(book, title, portrait, width, height) {
  const { canvas, context } = createCanvas(width, height);
  context.fillStyle = book.cover.color;
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#28151f";
  context.font = `700 ${Math.round(width * 0.045)}px Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";

  const titleLines = wrapText(context, title, width * 0.78);
  const titleLineHeight = width * 0.052;
  titleLines.forEach((line, index) => {
    context.fillText(line, width / 2, height * 0.08 + titleLineHeight * (index + 0.5));
  });

  context.globalCompositeOperation = "multiply";
  drawImageContain(context, portrait, width * 0.31, height * 0.3, width * 0.38, height * 0.61);
  context.globalCompositeOperation = "source-over";
  context.font = `500 ${Math.round(width * 0.018)}px Arial, sans-serif`;
  context.fillText("A story made especially for you", width / 2, height * 0.96);
  return canvas;
}

function createDedicationCanvas(dedication, sender, width, height) {
  const { canvas, context } = createCanvas(width, height);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  drawTextPanel(context, dedication, width, height);

  if (sender) {
    context.font = `500 ${Math.round(width * 0.022)}px Arial, sans-serif`;
    context.fillStyle = "#28151f";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(`From ${sender}`, width / 2, height * 0.88, width * 0.76);
  }

  return canvas;
}

function addCanvasPage(pdf, canvas, pageWidth, pageHeight, isFirstPage) {
  if (!isFirstPage) {
    pdf.addPage();
  }

  pdf.addImage(
    canvas.toDataURL("image/jpeg", JPEG_QUALITY),
    "JPEG",
    0,
    0,
    pageWidth,
    pageHeight,
    undefined,
    "FAST",
  );
  canvas.width = 0;
  canvas.height = 0;
}

export async function downloadPersonalizedPdf({
  book,
  selection,
  name,
  title,
  dedication,
  sender,
}) {
  if (!book.storyPages.length) {
    throw new Error("This book does not have any story pages to download.");
  }

  const firstPageImage = await loadImage(
    getPageArtworkPath(book, selection, book.storyPages[0]),
  );
  const { widthPt, heightPt } = getCanvasSize(getTextPlacement(book).canvas);
  const pixelWidth = Math.round(widthPt * PDF_PX_PER_PT);
  const pixelHeight = Math.round(heightPt * PDF_PX_PER_PT);
  const pdf = new jsPDF({
    orientation: widthPt >= heightPt ? "landscape" : "portrait",
    unit: "pt",
    format: [widthPt, heightPt],
    compress: true,
  });
  let isFirstPage = true;

  const portrait = await loadImage(getCharacterPortraitPath(book, selection));
  addCanvasPage(
    pdf,
    createCoverCanvas(book, title, portrait, pixelWidth, pixelHeight),
    widthPt,
    heightPt,
    isFirstPage,
  );
  isFirstPage = false;

  if (dedication) {
    addCanvasPage(
      pdf,
      createDedicationCanvas(dedication, sender, pixelWidth, pixelHeight),
      widthPt,
      heightPt,
      isFirstPage,
    );
  }

  for (const page of book.storyPages) {
    const image =
      page === book.storyPages[0]
        ? firstPageImage
        : await loadImage(getPageArtworkPath(book, selection, page));
    const { canvas, context } = createCanvas(pixelWidth, pixelHeight);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, pixelWidth, pixelHeight);
    drawImageContain(context, image, 0, 0, pixelWidth, pixelHeight);
    const textLayout = getPageTextLayout(book, page);
    drawPageText(
      context,
      textLayout.placements,
      [{ id: book.characters[0].id, name }],
      textLayout.canvas,
    );
    addCanvasPage(pdf, canvas, widthPt, heightPt, isFirstPage);
    isFirstPage = false;
  }

  const filenameName = name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  pdf.save(`${book.slug}-${filenameName || "personalized"}.pdf`);
}
