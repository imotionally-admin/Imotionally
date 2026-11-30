import { describe, expect, it } from "vitest";
import SARA_BOOK from "../../content/books/sara-and-the-little-fairy/book";
import {
  getCharacterPortraitPath,
  getPageArtworkPath,
  getPageTextLayout,
  getTextFontScale,
  getVariantKey,
  renderNameTokens,
  splitTextIntoBlocks,
  validateRecipientName,
} from "./render";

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
    const selection = { skinTone: "s2", hairColour: "hc2", hairStyle: "layer-cut" };

    expect(getVariantKey(SARA_BOOK, selection)).toBe("H1_S2_HC2");
    expect(getPageArtworkPath(SARA_BOOK, selection, SARA_BOOK.storyPages[0])).toBe(
      "/book/H1_S2_HC2/H1_S2_HC2/1.jpg",
    );
    expect(getCharacterPortraitPath(SARA_BOOK, selection)).toBe(
      "/book/H1_S2_HC2/H1_S2_HC2/H1_S2_HC2.jpg",
    );
  });
});

describe("story text placement", () => {
  it("supports British spelling for centered text alignment", () => {
    expect(getPageTextLayout(SARA_BOOK.storyPages[0]).defaults.align).toBe("center");
  });

  it("only reduces the configured font size when text would overflow its box", () => {
    const layout = getPageTextLayout(SARA_BOOK.storyPages[0]);
    const smallTextBox = { w: 6000, h: 4000 };
    const tightTextBox = { w: 500, h: 100 };

    expect(
      getTextFontScale("Short line.", smallTextBox, layout.defaults, layout.canvas),
    ).toBe(1);
    expect(
      getTextFontScale("A much longer line of copy that needs to wrap several times.", tightTextBox, layout.defaults, layout.canvas),
    ).toBeLessThan(1);
  });

  it("uses the page script and replaces its recipient name token", () => {
    const pageLayout = getPageTextLayout(SARA_BOOK.storyPages[0]);
    const personalizedScript = renderNameTokens(pageLayout.script, [
      { id: "c1", name: "Amara" },
    ]);

    expect(personalizedScript).toContain("Amara loved fairy stories.");
    expect(personalizedScript).not.toContain("{{c1.name}}");
  });

  it("splits page-three script at the sentence boundary between text boxes", () => {
    const pageLayout = getPageTextLayout(SARA_BOOK.storyPages[2]);
    const blocks = splitTextIntoBlocks(pageLayout.script, pageLayout.placements.length);

    expect(blocks[0]).toMatch(/But she looked sad\.$/);
    expect(blocks[1]).toMatch(/^“My magic is gone,” she whispered\./);
    expect(blocks[1]).not.toContain("whispered.Sara");
  });

  it("uses configured boxes and splits page copy across multiple placements", () => {
    const pageLayout = getPageTextLayout(SARA_BOOK.storyPages[2]);

    expect(pageLayout.placements.map(({ id }) => id)).toEqual([
      "p3-para-1",
      "p3-para-2",
    ]);
    expect(
      splitTextIntoBlocks(
        "One morning, Sara found something tiny shining in the grass. It was a little fairy!",
        pageLayout.placements.length,
      ),
    ).toEqual([
      "One morning, Sara found something tiny shining in the grass.",
      "It was a little fairy!",
    ]);
  });

  it("uses the default box for pages without explicit placement data", () => {
    const pageLayout = getPageTextLayout(SARA_BOOK.storyPages[3]);

    expect(pageLayout.placements).toEqual([
      { id: "p04-text", boxPct: { x: 10, y: 72, w: 80, h: 20 } },
    ]);
  });
});
