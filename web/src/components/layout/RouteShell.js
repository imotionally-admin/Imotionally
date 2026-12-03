"use client";

import { usePathname } from "next/navigation";
import styles from "./RouteShell.module.css";

export default function RouteShell({ children, header, footer }) {
  const pathname = usePathname();
  const isPersonalizationPage = /^\/books\/[^/]+\/personalize(?:\/|$)/.test(
    pathname ?? "",
  );

  return (
    <>
      {isPersonalizationPage ? null : header}
      <main
        id="main"
        className={
          isPersonalizationPage ? styles.personalizationMain : undefined
        }
      >
        {children}
      </main>
      {isPersonalizationPage ? null : footer}
    </>
  );
}
