"use client";

import { useSyncExternalStore } from "react";
import Button from "@/components/ui/Button";
import styles from "./CookieConsent.module.css";

const CONSENT_KEY = "imotionally-cookie-consent-v1";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("imotionally:cookie-consent", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("imotionally:cookie-consent", callback);
  };
}

function getSnapshot() {
  const storedConsent = window.localStorage.getItem(CONSENT_KEY);
  if (storedConsent === null) return true;

  try {
    const consent = JSON.parse(storedConsent);
    return consent.essential !== true || typeof consent.analytics !== "boolean";
  } catch {
    return true;
  }
}

export default function CookieConsent() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, () => true);

  function saveConsent(allowAnalytics) {
    const consent = { essential: true, analytics: allowAnalytics };
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    window.dispatchEvent(new Event("imotionally:cookie-consent"));
    window.dispatchEvent(
      new CustomEvent("imotionally:analytics-consent", {
        detail: { allowed: allowAnalytics },
      }),
    );
  }

  if (!visible) return null;

  return (
    <section
      className={styles.banner}
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
    >
      <div className={styles.copy}>
        <h2 id="cookie-consent-title">Your privacy matters</h2>
        <p id="cookie-consent-description">
          We use essential storage to keep the store working. Allow optional
          analytics to help us improve your experience.
        </p>
      </div>
      <div className={styles.actions}>
        <Button
          variant="secondary"
          arrow={false}
          onClick={() => saveConsent(false)}
        >
          Essential only
        </Button>
        <Button arrow={false} onClick={() => saveConsent(true)}>
          Allow all
        </Button>
      </div>
    </section>
  );
}
