"use client";

import { Suspense, createContext, useCallback, useContext, useMemo, useState } from "react";
import AuthModal from "@/components/auth/AuthModal";
import { getSafeRedirect } from "@/lib/auth/redirect";

const AuthModalContext = createContext(null);

export function AuthModalProvider({ children }) {
  const [modal, setModal] = useState(null);

  const openAuthModal = useCallback((mode = "login", redirect = "/") => {
    setModal({
      mode: ["register", "forgot"].includes(mode) ? mode : "login",
      redirect: getSafeRedirect(redirect, "/"),
    });
  }, []);

  const closeAuthModal = useCallback(() => setModal(null), []);

  const switchAuthMode = useCallback((mode) => {
    setModal((current) =>
      current
        ? { ...current, mode: ["register", "forgot"].includes(mode) ? mode : "login" }
        : current,
    );
  }, []);

  const value = useMemo(
    () => ({
      isOpen: Boolean(modal),
      openAuthModal,
      closeAuthModal,
    }),
    [modal, openAuthModal, closeAuthModal],
  );

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        {modal ? (
          <AuthModal
            mode={modal.mode}
            redirectTo={modal.redirect}
            onClose={closeAuthModal}
            onSwitchMode={switchAuthMode}
            onSuccess={closeAuthModal}
          />
        ) : null}
      </Suspense>
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error("useAuthModal must be used within AuthModalProvider");
  }
  return context;
}
