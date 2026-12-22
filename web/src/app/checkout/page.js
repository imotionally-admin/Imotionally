import { Suspense } from "react";
import CheckoutPage from "@/components/checkout/CheckoutPage";
import styles from "./page.module.css";

export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutRoute() {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <Suspense
          fallback={
            <div className={styles.loading} role="status">
              Loading secure checkout…
            </div>
          }
        >
          <CheckoutPage />
        </Suspense>
      </div>
    </section>
  );
}
