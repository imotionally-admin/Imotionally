import { describe, expect, it } from "vitest";
import SARA_BOOK from "../../content/books/sara-and-the-little-fairy/book";
import { normalizeBook } from "./normalizeBook";

describe("normalizeBook", () => {
  it("keeps textPlacement as book data with a resolved point canvas", () => {
    const book = normalizeBook(SARA_BOOK);

    expect(book.slug).toBe("sara-and-the-little-fairy");
    expect(book.textPlacement.canvas).toMatchObject({
      widthPt: 1280,
      heightPt: 640,
    });
    expect(book.textPlacement.pages.map((page) => page.id)).toEqual([
      "page-1",
      "page-2",
      "page-3",
    ]);
  });
});
