"use client";

import { useEffect, useId, useRef } from "react";
import Icon from "./Icon";
import styles from "./Modal.module.css";

export default function Modal({
  open,
  onClose,
  title,
  hideTitle = false,
  hideCloseButton = false,
  ariaLabel,
  dialogClassName = "",
  children,
  footer,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${dialogClassName}`}
      aria-labelledby={hideTitle ? undefined : titleId}
      aria-label={hideTitle ? ariaLabel : undefined}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className={styles.panel}>
        {!hideTitle || !hideCloseButton ? (
          <header className={styles.header}>
            {!hideTitle ? (
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
            ) : null}
            {!hideCloseButton ? (
              <button
                type="button"
                className={styles.close}
                onClick={onClose}
                aria-label="Close dialog"
              >
                <Icon name="close" />
              </button>
            ) : null}
          </header>
        ) : null}
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </dialog>
  );
}