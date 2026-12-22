import Skeleton from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function BooksLoading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading books">
      <div className="container">
        <div className={styles.heading}>
          <Skeleton width="45%" height="2.5rem" />
          <Skeleton width="65%" height="1.25rem" />
        </div>
        <div className={styles.catalog}>
          <Skeleton height="24rem" className={styles.filters} />
          <div className={styles.grid}>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} height="20rem" />
            ))}
          </div>
        </div>
      </div>
      <p className="visually-hidden" role="status">Loading books</p>
    </section>
  );
}
