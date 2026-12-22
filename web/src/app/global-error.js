"use client";

import Button from "@/components/ui/Button";
import styles from "./global-error.module.css";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className={styles.body}>
        <main className={styles.page}>
          <p className={styles.eyebrow}>Imotionally</p>
          <h1>We’re having a little <strong>trouble.</strong></h1>
          <p>Please refresh this page or try again in a moment.</p>
          <Button onClick={() => reset()}>Try again</Button>
        </main>
      </body>
    </html>
  );
}
