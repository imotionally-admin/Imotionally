import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import styles from "./not-found.module.css";

export const metadata = {
  title: "Page not found",
  description: "We couldn't find the page you were looking for.",
};

export default function NotFound() {
  return (
    <section className={`section ${styles.page}`}>
      <div className={`container ${styles.content}`}>
        <div className={styles.icon} aria-hidden="true">
          <Icon name="book" size="lg" />
        </div>
        <p className={styles.code}>404</p>
        <h1>Looks like this story <strong className="hl">turned a page.</strong></h1>
        <p className={styles.description}>
          We couldn’t find that page. Search for a book or head back to explore.
        </p>
        <form action="/search" className={styles.search}>
          <Input
            type="search"
            name="q"
            label="Search books"
            placeholder="Try a name, occasion, or theme"
          />
          <Button type="submit" arrow={false}>
            Search
          </Button>
        </form>
        <nav className={styles.links} aria-label="Helpful links">
          <Link href="/">Home</Link>
          <Link href="/books">Browse all books</Link>
        </nav>
      </div>
    </section>
  );
}
