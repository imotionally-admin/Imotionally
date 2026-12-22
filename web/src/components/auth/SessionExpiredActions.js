"use client";

import Button from "@/components/ui/Button";
import { useAuthModal } from "@/context/AuthModalContext";

export default function SessionExpiredActions() {
  const authModal = useAuthModal();

  return (
    <Button onClick={() => authModal.openAuthModal("login", "/account/orders")}>
      Sign in
    </Button>
  );
}
