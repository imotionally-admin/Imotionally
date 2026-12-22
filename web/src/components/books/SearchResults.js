import Link from "next/link";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import BookCard from "./BookCard";
import styles from "./SearchResults.module.css";

export default function SearchResults({ query, books }) {
  return (
    <section className={`section ${styles.page}`} aria-labelledby="search-title">
      <div className="container">
        <h1 id="search-title">
          Search <strong className="hl">books</strong>
        </h1>
        <form action="/search" className={styles.form}>
          <Input
            type="search"
            name="q"
            label="Search books"
            placeholder="Try a name, occasion, or theme"
            defaultValue={query}
            required
          />
          <Button type="submit" arrow={false}>
            Search
          </Button>
        </form>

        {query ? (
          books.length ? (
            <>
              <p className={styles.count} role="status">
                {books.length} {books.length === 1 ? "book" : "books"} found
                for “{query}”
              </p>
              <ul className={styles.grid} role="list">
                {books.map((book) => (
                  <li key={book.id}>
                    <BookCard book={book} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className={styles.empty} role="status">
              <h2>No books found</h2>
              <p>Try a different name, occasion, or theme.</p>
              <Link href="/books">Browse all books</Link>
            </div>
          )
        ) : (
          <p className={styles.prompt} role="status">
            Enter a name, occasion, or theme to find a story.
          </p>
        )}
      </div>
    </section>
  );
}
