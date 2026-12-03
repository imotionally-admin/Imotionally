"use client";

import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./DedicationStep.module.css";

export default function DedicationStep({
  name,
  dedication,
  setDedication,
  sender,
  setSender,
}) {
  return (
    <section
      className={`${styles.panel} ${stepStyles.panel}`}
      aria-labelledby="dedication-title"
    >
      <div
        className={`${styles.panelHeading} ${stepStyles.messagePanelHeading}`}
      >
        <div>
          <p className={styles.eyebrow}>Step 3 of 4</p>
          <h2 id="dedication-title">
            Looks great! Now write a loving message for the reader
          </h2>
        </div>
      </div>

      <div className={stepStyles.messageFields}>
        <label className={styles.fieldLabel} htmlFor="dedication">
          Your message
        </label>
        <textarea
          id="dedication"
          className={`${styles.textarea} ${stepStyles.messageTextarea}`}
          value={dedication}
          onChange={(event) => setDedication(event.target.value)}
          maxLength={300}
          rows={5}
          placeholder={`Dear ${name}, ...`}
          aria-describedby="dedication-help dedication-count"
        />
        <div
          className={`${styles.inputFooter} ${stepStyles.messageInputFooter}`}
        >
          <p className={styles.helpText} id="dedication-help">
            Your message will be printed exactly as written.
          </p>
          <span className={styles.characterCount} id="dedication-count">
            {dedication.length} / 300
          </span>
        </div>
        <label className={styles.fieldLabel} htmlFor="sender">
          From / sender
        </label>
        <div className={styles.inputRow}>
          <input
            id="sender"
            className={styles.textInput}
            value={sender}
            onChange={(event) => setSender(event.target.value)}
            maxLength={40}
            placeholder="Mum & Dad"
            aria-describedby="sender-count"
          />
          <span className={styles.characterCount} id="sender-count">
            {sender.length} / 40
          </span>
        </div>
      </div>
    </section>
  );
}
