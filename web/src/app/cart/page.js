import { Suspense } from "react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import CartPage from "@/components/cart/CartPage";
import styles from "./page.module.css";

export const metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

function CartLoading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading cart">
      <div className="container">
        <div className={styles.skeleton} aria-hidden="true" />
      </div>
    </section>
  );
}

export default function CartRoute() {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Books", href: "/books" },
            { label: "Your cart" },
          ]}
        />
        <Suspense fallback={<CartLoading />}>
          <CartPage />
        </Suspense>
      </div>
    </section>
  );
}
