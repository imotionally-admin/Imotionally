import { Suspense } from "react";
import AuthForm from "./AuthForm";
import styles from "./AuthPage.module.css";

function AuthFallback() {
  return <div className={styles.fallback} role="status" />;
}

export default function AuthPage({ mode }) {
  return (
    <section className={`section ${styles.page}`}>
      <div className="container">
        <Suspense fallback={<AuthFallback />}>
          <AuthForm mode={mode} />
        </Suspense>
      </div>
    </section>
  );
}
