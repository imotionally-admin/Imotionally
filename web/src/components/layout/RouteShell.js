"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import styles from "./RouteShell.module.css";

export default function RouteShell(props) {
  return (
    <Suspense
      fallback={
        <main id="main" aria-busy="true">
          <div className="container section">Loading page…</div>
        </main>
      }
    >
      <RouteShellContent {...props} />
    </Suspense>
  );
}

function RouteShellContent({ children, header, footer }) {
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
