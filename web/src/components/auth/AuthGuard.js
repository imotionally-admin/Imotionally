"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import Button from "@/components/ui/Button";
import styles from "./AuthGuard.module.css";

export default function AuthGuard({ children }) {
  const auth = useAuth();
  const pathname = usePathname();
  const { openAuthModal } = useAuthModal();

  useEffect(() => {
    if (!auth.loading && auth.configured && !auth.user) {
      openAuthModal("login", pathname || "/account");
    }
  }, [auth.loading, auth.configured, auth.user, pathname, openAuthModal]);

  if (auth.loading) {
    return (
      <div className={styles.status} role="status">
        Loading your account…
      </div>
    );
  }

  if (!auth.configured) {
    return (
      <div className={styles.status} role="alert">
        {auth.configurationMessage}
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className={styles.status} role="status">
        <p>Sign in to access your account.</p>
        <Button onClick={() => openAuthModal("login", pathname || "/account")}>
          Sign in
        </Button>
      </div>
    );
  }

  if (auth.user.isAnonymous) {
    return (
      <div className={styles.status} role="alert">
        Sign in with an email or Google account to access your account.
        <Button onClick={() => openAuthModal("login", pathname || "/account")}>
          Sign in
        </Button>
      </div>
    );
  }

  return children;
}
