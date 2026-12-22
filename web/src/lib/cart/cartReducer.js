export const CART_STORAGE_KEY = "imotionally:cart:v1";
export const CART_STORAGE_VERSION = 1;

export const initialCartState = {
  lines: [],
  priceSnapshots: {},
  catalogInfo: {},
  priceStatus: "pending",
  priceChanges: [],
  storageError: "",
  storageReady: false,
  hydrated: false,
  revision: 0,
  revalidationRequest: 0,
};

function revise(state, updates) {
  return { ...state, ...updates, revision: state.revision + 1 };
}

export function cartReducer(state, action) {
  switch (action.type) {
    case "hydrate":
      return {
        ...state,
        ...action.payload,
        hydrated: true,
        revision: state.revision + 1,
      };
    case "add-line": {
      const exists = state.lines.some(
        (line) => line.lineId === action.line.lineId,
      );
      const lines = exists
        ? state.lines.map((line) =>
            line.lineId === action.line.lineId ? action.line : line,
          )
        : [...state.lines, action.line];
      return revise(state, { lines, priceStatus: "checking" });
    }
    case "merge-lines": {
      const merged = new Map(
        action.lines.map((line) => [line.lineId, line]),
      );
      state.lines.forEach((line) => merged.set(line.lineId, line));
      const lines = [...merged.values()];
      return lines === state.lines
        ? state
        : { ...state, lines, priceStatus: "checking", revision: state.revision + 1 };
    }
    case "update-line":
      return revise(state, {
        lines: state.lines.map((line) =>
          line.lineId === action.lineId
            ? { ...line, ...action.updates }
            : line,
        ),
        priceStatus: "checking",
      });
    case "remove-line":
      return revise(state, {
        lines: state.lines.filter((line) => line.lineId !== action.line.lineId),
        priceStatus: "checking",
      });
    case "restore-line": {
      if (state.lines.some((line) => line.lineId === action.line.lineId)) {
        return state;
      }
      return revise(state, {
        lines: [...state.lines, action.line],
        priceStatus: "checking",
      });
    }
    case "revalidation-start":
      return {
        ...state,
        priceStatus: "checking",
        revalidationRequest: state.revalidationRequest + 1,
      };
    case "revalidated": {
      const priceSnapshots = { ...state.priceSnapshots };
      const catalogInfo = { ...state.catalogInfo };
      const priceChanges = [];
      action.items.forEach((item) => {
        if (item.pricePaise !== null) {
          const previousPrice = priceSnapshots[item.lineId];
          if (
            Number.isSafeInteger(previousPrice) &&
            previousPrice !== item.pricePaise
          ) {
            priceChanges.push({
              lineId: item.lineId,
              previousPrice,
              currentPrice: item.pricePaise,
            });
          }
          priceSnapshots[item.lineId] = item.pricePaise;
        }
        if (item.book) catalogInfo[item.slug] = item.book;
      });
      return {
        ...state,
        priceSnapshots,
        catalogInfo,
        priceChanges,
        priceStatus: action.items.every((item) => item.available)
          ? "verified"
          : "unavailable",
      };
    }
    case "revalidation-error":
      return { ...state, priceStatus: "error" };
    case "acknowledge-prices":
      return { ...state, priceChanges: [] };
    case "storage-error":
      return { ...state, storageError: action.message };
    case "clear-storage-error":
      return { ...state, storageError: "" };
    default:
      return state;
  }
}
