import { Suspense } from "react";
import AuthGuard from "@/components/auth/AuthGuard";
import AccountPage from "@/components/account/AccountPage";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import styles from "../page.module.css";

export const metadata = {
  title: "Your orders",
  robots: { index: false, follow: false },
};

function AccountLoading() {
  return <div className={styles.loading} role="status">Loading your orders…</div>;
}

export default function AccountOrdersRoute() {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Your account", href: "/account" },
            { label: "Your orders" },
          ]}
        />
        <Suspense fallback={<AccountLoading />}>
          <AuthGuard>
            <AccountPage initialTab="orders" />
          </AuthGuard>
        </Suspense>
      </div>
    </section>
  );
}
