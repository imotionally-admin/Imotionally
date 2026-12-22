import Skeleton from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function ContentLoading() {
  return (
    <section className={`section ${styles.page}`} aria-label="Loading content">
      <div className="container container--narrow" aria-hidden="true">
        <Skeleton width="30%" height="1rem" />
        <Skeleton width="70%" height="3rem" />
        <Skeleton width="60%" height="1.25rem" />
        <Skeleton height="12rem" />
      </div>
      <p className="visually-hidden" role="status">Loading page content</p>
    </section>
  );
}
