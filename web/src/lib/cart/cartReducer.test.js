import { describe, expect, it } from "vitest";
import { cartReducer, initialCartState } from "./cartReducer";

const line = {
  lineId: "line-1",
  bookId: "book-1",
  slug: "book-one",
  format: "soft-cover",
  quantity: 1,
  coverColor: "pink",
  personalization: {
    characters: [],
    dedication: "",
    coverName: "Sara",
    coverCharacterId: "c1",
  },
};

describe("cartReducer", () => {
  it("adds and updates a line without duplicating its identity", () => {
    const added = cartReducer(initialCartState, {
      type: "add-line",
      line,
    });
    const updated = cartReducer(added, {
      type: "update-line",
      lineId: line.lineId,
      updates: { quantity: 10 },
    });

    expect(updated.lines).toHaveLength(1);
    expect(updated.lines[0].quantity).toBe(10);
  });

  it("supports removal and undo restoration", () => {
    const added = cartReducer(initialCartState, {
      type: "add-line",
      line,
    });
    const removed = cartReducer(added, {
      type: "remove-line",
      line,
    });
    const restored = cartReducer(removed, {
      type: "restore-line",
      line,
    });

    expect(removed.lines).toEqual([]);
    expect(restored.lines).toEqual([line]);
  });

  it("records price changes discovered during revalidation", () => {
    const hydrated = cartReducer(initialCartState, {
      type: "hydrate",
      payload: {
        ...initialCartState,
        lines: [line],
        priceSnapshots: { [line.lineId]: 120000 },
        storageReady: true,
      },
    });
    const checked = cartReducer(hydrated, {
      type: "revalidated",
      items: [
        {
          lineId: line.lineId,
          slug: line.slug,
          available: true,
          pricePaise: 130000,
          book: { title: "Book One" },
        },
      ],
    });

    expect(checked.priceStatus).toBe("verified");
    expect(checked.priceChanges).toEqual([
      {
        lineId: line.lineId,
        previousPrice: 120000,
        currentPrice: 130000,
      },
    ]);
  });
});
