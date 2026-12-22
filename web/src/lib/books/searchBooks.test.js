import { describe, expect, it } from "vitest";
import { matchesBookSearch } from "./searchBooks";

const book = {
  title: "Mira and the Moon",
  description: "A birthday story for a brave child.",
  ageGroup: "Ages 3–7",
  theme: "Fantasy",
  recipients: ["Kids"],
  occasions: ["Mother's Day"],
};

describe("matchesBookSearch", () => {
  it("matches words across book fields without regard to case or punctuation", () => {
    expect(matchesBookSearch(book, "MOTHER'S fantasy")).toBe(true);
    expect(matchesBookSearch(book, "ages 3 7")).toBe(true);
  });

  it("requires every search term to match and treats an empty query as unfiltered", () => {
    expect(matchesBookSearch(book, "moon unavailable")).toBe(false);
    expect(matchesBookSearch(book, "  ")).toBe(true);
  });
});
