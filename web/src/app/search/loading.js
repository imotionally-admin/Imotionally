import Skeleton from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function SearchLoading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading search">
      <div className="container" aria-hidden="true">
        <Skeleton width="35%" height="3rem" className={styles.heading} />
        <Skeleton width="65%" height="3rem" className={styles.search} />
        <div className={styles.grid}>
          <Skeleton height="20rem" />
          <Skeleton height="20rem" />
          <Skeleton height="20rem" />
        </div>
      </div>
      <p className="visually-hidden" role="status">Loading search results</p>
    </section>
  );
}
