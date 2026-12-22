"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { isCartLine } from "@/lib/cart/cartLine";
import { getFirebaseClient } from "@/lib/firebase/client";
import {
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  cartReducer,
  initialCartState,
} from "@/lib/cart/cartReducer";

const CartContext = createContext(null);

function readStoredCart(raw) {
  const parsed = JSON.parse(raw);
  if (
    !parsed ||
    parsed.version !== CART_STORAGE_VERSION ||
    !Array.isArray(parsed.lines) ||
    !parsed.lines.every(isCartLine)
  ) {
    throw new Error("The saved cart has an unsupported or invalid format.");
  }

  return {
    lines: parsed.lines,
    priceSnapshots:
      parsed.priceSnapshots && typeof parsed.priceSnapshots === "object"
        ? parsed.priceSnapshots
        : {},
    catalogInfo:
      parsed.catalogInfo && typeof parsed.catalogInfo === "object"
        ? parsed.catalogInfo
        : {},
    storageReady: true,
    storageError: "",
  };
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const auth = useAuth();
  const toast = useToast();
  const notifiedStorageErrorRef = useRef("");
  const currentStateRef = useRef(state);
  const syncedUidRef = useRef(null);

  useEffect(() => {
    currentStateRef.current = state;
  }, [state]);

  useEffect(() => {
    let raw;
    try {
      raw = window.localStorage.getItem(CART_STORAGE_KEY);
      dispatch({
        type: "hydrate",
        payload: raw
          ? readStoredCart(raw)
          : { ...initialCartState, storageReady: true },
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Saved cart data could not be read.";
      dispatch({
        type: "hydrate",
        payload: {
          ...initialCartState,
          storageReady: false,
          storageError: message,
        },
      });
    }
  }, []);

  useEffect(() => {
    if (!state.hydrated || !auth.configured || !auth.user) {
      syncedUidRef.current = null;
      return undefined;
    }

    const uid = auth.user.uid;
    const client = getFirebaseClient();
    if (!client.configured || !client.db) return undefined;
    let active = true;

    async function mergeGuestCart() {
      try {
        const cartRef = doc(client.db, "users", uid, "carts", "current");
        const snapshot = await getDoc(cartRef);
        const remoteLines =
          snapshot.exists() && Array.isArray(snapshot.data().lines)
            ? snapshot.data().lines.filter(isCartLine)
            : [];
        const merged = new Map(
          remoteLines.map((line) => [line.lineId, line]),
        );
        currentStateRef.current.lines.forEach((line) =>
          merged.set(line.lineId, line),
        );
        const lines = [...merged.values()];

        if (!active) return;
        dispatch({ type: "merge-lines", lines });
        syncedUidRef.current = uid;
        await setDoc(
          cartRef,
          {
            version: 1,
            lines,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch {
        if (active) {
          toast.error(
            "Your browser cart is available, but it couldn’t sync to your account.",
          );
        }
      }
    }

    mergeGuestCart();
    return () => {
      active = false;
      syncedUidRef.current = null;
    };
  }, [auth.configured, auth.user, state.hydrated, toast]);

  useEffect(() => {
    if (
      !state.hydrated ||
      !auth.user ||
      syncedUidRef.current !== auth.user.uid
    ) {
      return;
    }

    const client = getFirebaseClient();
    if (!client.configured || !client.db) return;
    const cartRef = doc(client.db, "users", auth.user.uid, "carts", "current");
    setDoc(
      cartRef,
      {
        version: 1,
        lines: state.lines,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ).catch(() => {
      toast.error(
        "Your latest cart changes couldn’t sync to your account. They remain saved in this browser.",
      );
    });
  }, [auth.user, state.hydrated, state.lines, toast]);

  useEffect(() => {
    if (!state.hydrated || !state.storageReady) return;

    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({
          version: CART_STORAGE_VERSION,
          lines: state.lines,
          priceSnapshots: state.priceSnapshots,
          catalogInfo: state.catalogInfo,
        }),
      );
      if (state.storageError) dispatch({ type: "clear-storage-error" });
    } catch {
      const message =
        "Your cart could not be saved in this browser. Keep this tab open or try clearing browser storage.";
      dispatch({ type: "storage-error", message });
      if (notifiedStorageErrorRef.current !== message) {
        notifiedStorageErrorRef.current = message;
        toast.error(message);
      }
    }
  }, [
    state.hydrated,
    state.storageReady,
    state.lines,
    state.priceSnapshots,
    state.catalogInfo,
    state.storageError,
    toast,
  ]);

  useEffect(() => {
    if (!state.hydrated) return undefined;
    if (state.lines.length === 0) {
      dispatch({ type: "revalidated", items: [] });
      return undefined;
    }

    const controller = new AbortController();
    async function verifyCart() {
      try {
        const response = await fetch("/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: state.lines }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "The cart could not be verified.");
        }
        if (!Array.isArray(result.items)) {
          throw new Error("The cart verification response was invalid.");
        }
        dispatch({ type: "revalidated", items: result.items });
      } catch (error) {
        if (error.name === "AbortError") return;
        dispatch({ type: "revalidation-error" });
        toast.error(
          error instanceof Error
            ? error.message
            : "The cart could not be verified. Please try again.",
        );
      }
    }

    verifyCart();
    return () => controller.abort();
  }, [
    state.hydrated,
    state.lines,
    state.revision,
    state.revalidationRequest,
    toast,
  ]);

  useEffect(() => {
    function syncFromOtherTab(event) {
      if (event.key !== CART_STORAGE_KEY && event.key !== null) return;
      try {
        dispatch({
          type: "hydrate",
          payload: event.newValue
            ? readStoredCart(event.newValue)
            : { ...initialCartState, storageReady: true },
        });
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "The cart from another tab could not be loaded.",
        );
      }
    }

    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, [toast]);

  const addLine = useCallback(
    (line) => {
      if (!isCartLine(line)) {
        throw new Error("The personalized book details are incomplete.");
      }
      dispatch({ type: "add-line", line });
    },
    [dispatch],
  );

  const updateLine = useCallback(
    (lineId, updates) => {
      const current = state.lines.find((line) => line.lineId === lineId);
      if (!current) throw new Error("This cart item is no longer available.");
      const updated = { ...current, ...updates };
      if (!isCartLine(updated)) {
        throw new Error("The updated cart details are invalid.");
      }
      dispatch({ type: "update-line", lineId, updates });
    },
    [state.lines],
  );

  const removeLine = useCallback(
    (lineId) => {
      const line = state.lines.find((item) => item.lineId === lineId);
      if (!line) return null;
      dispatch({ type: "remove-line", line });
      return line;
    },
    [state.lines],
  );

  const restoreLine = useCallback((line) => {
    if (!isCartLine(line)) {
      throw new Error("This cart item could not be restored.");
    }
    dispatch({ type: "restore-line", line });
  }, []);

  const getLine = useCallback(
    (lineId) => state.lines.find((line) => line.lineId === lineId) ?? null,
    [state.lines],
  );

  const refreshPricing = useCallback(() => {
    dispatch({ type: "revalidation-start" });
  }, []);
  const discardUnreadableCart = useCallback(() => {
    try {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      dispatch({
        type: "hydrate",
        payload: { ...initialCartState, storageReady: true },
      });
    } catch {
      const message =
        "Saved cart data could not be cleared. Check your browser storage settings and try again.";
      dispatch({ type: "storage-error", message });
      toast.error(message);
    }
  }, [toast]);
  const acknowledgePrices = useCallback(() => {
    dispatch({ type: "acknowledge-prices" });
  }, []);

  const api = useMemo(
    () => ({
      ...state,
      addLine,
      updateLine,
      removeLine,
      restoreLine,
      getLine,
      refreshPricing,
      acknowledgePrices,
      discardUnreadableCart,
      itemCount: state.lines.reduce((total, line) => total + line.quantity, 0),
    }),
    [
      state,
      addLine,
      updateLine,
      removeLine,
      restoreLine,
      getLine,
      refreshPricing,
      acknowledgePrices,
      discardUnreadableCart,
    ],
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
