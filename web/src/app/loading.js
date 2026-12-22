import Skeleton from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading page">
      <div className={`container ${styles.content}`} aria-hidden="true">
        <Skeleton width="35%" height="1rem" />
        <Skeleton width="70%" height="3rem" />
        <Skeleton width="52%" height="1.25rem" />
        <div className={styles.cards}>
          <Skeleton height="12rem" />
          <Skeleton height="12rem" />
          <Skeleton height="12rem" />
        </div>
      </div>
      <p className="visually-hidden" role="status">Loading page content</p>
    </section>
  );
}
