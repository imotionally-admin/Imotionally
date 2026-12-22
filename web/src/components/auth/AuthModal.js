"use client";

import { usePathname, useRouter } from "next/navigation";
import Modal from "@/components/ui/Modal";
import AuthForm from "./AuthForm";
import { getSafeRedirect } from "@/lib/auth/redirect";
import styles from "./AuthModal.module.css";

export default function AuthModal({
  mode,
  redirectTo,
  onClose,
  onSwitchMode,
  onSuccess,
}) {
  const router = useRouter();
  const pathname = usePathname();

  function completeSignIn() {
    const redirect = getSafeRedirect(redirectTo, pathname || "/");
    onSuccess();
    if (redirect !== pathname) router.replace(redirect);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === "forgot" ? "Reset your password" : undefined}
      hideTitle={mode !== "forgot"}
      hideCloseButton
      ariaLabel="Account access"
      dialogClassName={styles.dialog}
    >
      <div>
        <AuthForm
          key={mode}
          mode={mode}
          redirectTo={redirectTo}
          onSwitchMode={onSwitchMode}
          onClose={onClose}
          onSuccess={completeSignIn}
        />
      </div>
    </Modal>
  );
}
