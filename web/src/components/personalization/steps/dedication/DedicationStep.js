"use client";

import styles from "../../PersonalizationWizard.module.css";
import stepStyles from "./DedicationStep.module.css";

export function DedicationFields({
  name,
  dedication,
  setDedication,
  sender,
  setSender,
  compact = false,
}) {
  return (
      <div className={`${stepStyles.messageFields} ${compact ? stepStyles.messageFieldsCompact : ""}`}>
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
  );
}

export default function DedicationStep(props) {
  return <DedicationFields {...props} />;
}
