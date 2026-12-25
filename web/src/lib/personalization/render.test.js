import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeBookPackage } from "../books/normalizeBook";
import {
  boxPtToPixels,
  getCharacterPortraitPath,
  getDesignToPixelTransform,
  getPageArtworkPath,
  getPageTextLayout,
  getPlacementBox,
  getPlacementStyle,
  getPlacementText,
  getVariantKey,
  renderNameTokens,
  validateRecipientName,
} from "./render";

const manifestPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../content/books/sara-and-the-little-fairy/manifest.json",
);
const SARA_BOOK = normalizeBookPackage(
  JSON.parse(readFileSync(manifestPath, "utf8")),
);

describe("recipient name personalization", () => {
  it("accepts valid names and rejects short, long, or unsupported values", () => {
    const nameField = SARA_BOOK.characters[0].nameField;

    expect(validateRecipientName("Sara", nameField)).toBe("");
    expect(validateRecipientName("Alexandria", nameField)).toBe("");
    expect(validateRecipientName("Alexandrias", nameField)).toContain("no more than");
    expect(validateRecipientName("Sara O'Ne", nameField)).toContain("letters");
    expect(validateRecipientName("Sara-Nic", nameField)).toContain("letters");
    expect(validateRecipientName("A", nameField)).toContain("at least");
    expect(validateRecipientName("A name that is too long", nameField)).toContain("no more than");
    expect(validateRecipientName("Sara123", nameField)).toContain("letters");
  });

  it("replaces the character's name token in story copy", () => {
    expect(
      renderNameTokens("{{c1.name}} found a fairy. {{c1.name}} smiled.", [
        { id: "c1", name: "Amara" },
      ]),
    ).toBe("Amara found a fairy. Amara smiled.");
  });
});

describe("book artwork selection", () => {
  it("resolves the selected skin and hair-colour variation for page and character art", () => {
    const selection = {
      appearanceChoices: {
        skinTone: "s2",
        hairColour: "hc2",
        hairStyle: "bob",
      },
    };

    expect(getVariantKey(SARA_BOOK, selection)).toBe("H1_S2_HC2");
    expect(getPageArtworkPath(SARA_BOOK, selection, SARA_BOOK.storyPages[0])).toBe(
      `/books/${SARA_BOOK.slug}/v${SARA_BOOK.build.version}/art/preview/H1_S2_HC2/1.webp`,
    );
    expect(getCharacterPortraitPath(SARA_BOOK, selection)).toBe(
      `/books/${SARA_BOOK.slug}/v${SARA_BOOK.build.version}/covers/portraits/H1_S2_HC2.webp`,
    );
  });
});

describe("name line placement", () => {
  const firstPage = SARA_BOOK.storyPages[0];

  it("merges the default typography into each line", () => {
    const [placement] = getPageTextLayout(SARA_BOOK, firstPage).placements;

    expect(placement.id).toBe("p1-text");
    expect(placement.align).toBe("center");
    expect(placement.fontFamily).toBe("Book Antiqua");
    expect(placement.sizePt).toBe(18);
    expect(placement.lineHeightPt).toBe(22);
    expect(placement.color).toBe("#ffffff");
  });

  it("uses the canvas of the client's first spread", () => {
    const { canvas } = getPageTextLayout(SARA_BOOK, firstPage);

    expect(canvas).toMatchObject({
      widthPx: 2560,
      heightPx: 1280,
      widthPt: 1280,
      heightPt: 640,
    });
  });

  it("converts the client point box to percentages of the page", () => {
    const layout = getPageTextLayout(SARA_BOOK, firstPage);
    const box = getPlacementBox(layout.placements[0], layout.canvas);

    expect(box.x).toBeCloseTo(12.3047, 3);
    expect(box.y).toBeCloseTo(59.8438, 3);
    expect(box.w).toBeCloseTo(23.4375, 3);
    expect(box.h).toBeCloseTo(3.4375, 3);
  });

  it("places later pages from the same point canvas, not the artwork pixel size", () => {
    const layout = getPageTextLayout(SARA_BOOK, SARA_BOOK.storyPages[1]);
    const box = getPlacementBox(layout.placements[0], layout.canvas);

    expect(layout.placements[0].id).toBe("p2-text");
    expect(box.x).toBeCloseTo(70.418, 3);
    expect(box.y).toBeCloseTo(29.109, 3);
    expect(box.w).toBeCloseTo(25.571, 3);
    expect(box.h).toBeCloseTo(10.128, 3);
  });

  it("maps client points onto the actual artwork pixels", () => {
    const layout = getPageTextLayout(SARA_BOOK, SARA_BOOK.storyPages[0]);
    const transform = getDesignToPixelTransform(layout.canvas, 8500, 4250);
    const box = boxPtToPixels(layout.placements[0].boxPt, transform);

    expect(transform.scale).toBeCloseTo(8500 / 1280, 5);
    expect(transform.offsetX).toBeCloseTo(0, 5);
    expect(transform.offsetY).toBeCloseTo(0, 5);
    expect(box.x).toBeCloseTo(157.5 * (8500 / 1280), 3);
    expect(box.y).toBeCloseTo(383 * (8500 / 1280), 3);
    expect(layout.placements[0].sizePt * transform.scale).toBeCloseTo(
      18 * (8500 / 1280),
      3,
    );
  });

  it("reads page-3 lines from the book manifest", () => {
    const layout = getPageTextLayout(SARA_BOOK, SARA_BOOK.storyPages[2]);

    expect(layout.placements.map(({ id }) => id)).toEqual(["p3-text"]);
    expect(getPlacementText(layout.placements[0], [{ id: "c1", name: "Amara" }])).toBe(
      "Amara gently asked,\n“Can I help you?”",
    );
  });

  it("scales font size and line height with the page and never shrinks them", () => {
    const layout = getPageTextLayout(SARA_BOOK, firstPage);
    const style = getPlacementStyle(layout.placements[0], layout.canvas);

    expect(style.fontSize.endsWith("cqw")).toBe(true);
    expect(parseFloat(style.fontSize)).toBeCloseTo(1.40625, 5);
    expect(style.lineHeight).toBeCloseTo(22 / 18, 5);
  });

  it("fills the recipient name into the line template", () => {
    const [placement] = getPageTextLayout(SARA_BOOK, firstPage).placements;

    expect(getPlacementText(placement, [{ id: "c1", name: "Amara" }])).toBe(
      "Amara loved fairy stories.",
    );
  });

  it("returns no lines for pages without name text", () => {
    expect(getPageTextLayout(SARA_BOOK, { id: "p99", artwork: 99 }).placements).toEqual([]);
  });
});
