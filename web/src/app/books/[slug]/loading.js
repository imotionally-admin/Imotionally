import Skeleton from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function BookDetailLoading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading book">
      <div className={`container ${styles.layout}`} aria-hidden="true">
        <Skeleton height="34rem" />
        <div className={styles.details}>
          <Skeleton width="35%" height="1rem" />
          <Skeleton width="80%" height="3rem" />
          <Skeleton width="55%" height="1.25rem" />
          <Skeleton height="7rem" />
          <Skeleton width="60%" height="3rem" />
        </div>
      </div>
      <p className="visually-hidden" role="status">Loading book details</p>
    </section>
  );
}
