import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeBookPackage } from "./normalizeBook";

const manifestPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../content/books/sara-and-the-little-fairy/manifest.json",
);
const SARA_BOOK = normalizeBookPackage(
  JSON.parse(readFileSync(manifestPath, "utf8")),
);

describe("normalizeBook", () => {
  it("maps package manifests to storefront catalog and personalization data", () => {
    const book = SARA_BOOK;
    expect(book.slug).toBe("sara-and-the-little-fairy");
    expect(book.canvas).toMatchObject({
      widthPx: 2560,
      heightPx: 1280,
      widthPt: 1280,
      heightPt: 640,
    });
    expect(book.formats.map(({ id }) => id)).toEqual([
      "soft-cover",
      "hard-cover",
      "ebook",
    ]);
    expect(book.storyPages).toHaveLength(9);
    expect(book.storyPages[0].text).toContain("{{c1.name}}");
  });
});
