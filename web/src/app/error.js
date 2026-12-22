"use client";

import Button from "@/components/ui/Button";
import styles from "./error.module.css";

export default function Error({ reset }) {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <p className={styles.eyebrow}>Something went wrong</p>
        <h1>Let’s try that <strong className="hl">again.</strong></h1>
        <p>We couldn’t load this page just now. Your saved details are safe.</p>
        <Button onClick={() => reset()}>Try again</Button>
      </div>
    </section>
  );
}
