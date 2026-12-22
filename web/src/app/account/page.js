import { Suspense } from "react";
import AuthGuard from "@/components/auth/AuthGuard";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import AccountPage from "@/components/account/AccountPage";
import styles from "./page.module.css";

export const metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

function AccountLoading() {
  return <div className={styles.loading} role="status">Loading your account…</div>;
}

export default function AccountRoute() {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Your account" }]} />
        <Suspense fallback={<AccountLoading />}>
          <AuthGuard>
            <AccountPage />
          </AuthGuard>
        </Suspense>
      </div>
    </section>
  );
}
