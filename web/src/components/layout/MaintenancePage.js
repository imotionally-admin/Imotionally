import styles from "./MaintenancePage.module.css";

export default function MaintenancePage() {
  return (
    <main id="main" className={styles.page}>
      <meta name="robots" content="noindex, nofollow" />
      <div className={`container ${styles.content}`}>
        <p className={styles.eyebrow}>A little pause</p>
        <h1>We’ll be <strong className="hl">back soon.</strong></h1>
        <p>
          We’re making a few thoughtful updates to the store. Please check back
          shortly.
        </p>
      </div>
    </main>
  );
}
