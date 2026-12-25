import { describe, expect, it } from "vitest";
import { isCartLine } from "./cartLine";

const line = {
  lineId: "line-1",
  bookId: "book-one",
  slug: "book-one",
  bookVersion: 4,
  contentHash: "a".repeat(64),
  format: "limited-edition",
  quantity: 1,
  coverColor: "indigo",
  personalization: {
    dedication: "",
    coverName: "Ari",
    coverCharacterId: "child",
    characters: [{
      id: "child",
      name: "Ari",
      skinTone: "",
      hairColour: "",
      hairStyle: "",
      gender: "none",
      appearanceChoices: { outfit: "astronaut" },
    }],
  },
};

describe("manifest-driven cart lines", () => {
  it("accepts package-defined formats, colors, and appearance choice ids", () => {
    expect(isCartLine(line)).toBe(true);
  });

  it("rejects malformed package version identity", () => {
    expect(isCartLine({ ...line, contentHash: "invalid" })).toBe(false);
    expect(isCartLine({ ...line, bookVersion: 0 })).toBe(false);
  });
});
