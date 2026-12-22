"use client";

import { useSyncExternalStore } from "react";
import Icon from "@/components/ui/Icon";
import { ANNOUNCEMENT_CONFIG } from "@/lib/data/site";
import styles from "./AnnouncementBar.module.css";

const DISMISSED_KEY = "imotionally-announcement-dismissed";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener("imotionally:announcement-dismissed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("imotionally:announcement-dismissed", callback);
  };
}

function getSnapshot() {
  return (
    window.sessionStorage.getItem(DISMISSED_KEY) !==
    ANNOUNCEMENT_CONFIG.version
  );
}

export default function AnnouncementBar() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, () => true);

  if (!ANNOUNCEMENT_CONFIG.enabled || !visible) return null;

  function dismiss() {
    window.sessionStorage.setItem(
      DISMISSED_KEY,
      ANNOUNCEMENT_CONFIG.version,
    );
    window.dispatchEvent(new Event("imotionally:announcement-dismissed"));
  }

  return (
    <aside className={styles.bar} aria-label="Store announcement">
      <p>{ANNOUNCEMENT_CONFIG.message}</p>
      <button
        type="button"
        className={styles.close}
        onClick={dismiss}
        aria-label="Dismiss announcement"
      >
        <Icon name="close" size="sm" />
      </button>
    </aside>
  );
}
