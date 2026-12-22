import { cacheLife, cacheTag } from "next/cache";
import { getCatalogBooks } from "@/lib/books/repository";
import { matchesBookSearch } from "@/lib/books/searchBooks";

export async function getPublishedBooks() {
  "use cache";
  cacheLife("hours");
  cacheTag("books");
  return getCatalogBooks().filter((book) => book.published);
}

export async function getFeaturedBooks(limit = 3) {
  const books = await getPublishedBooks();
  return books.filter((book) => book.featured).slice(0, limit);
}

export async function getBookBySlug(slug) {
  "use cache";
  cacheLife("hours");
  cacheTag("books", `book:${slug}`);
  const books = await getPublishedBooks();
  return books.find((book) => book.slug === slug) ?? null;
}

export async function getRelatedBooks(slug) {
  "use cache";
  cacheLife("hours");
  cacheTag("books", `book:${slug}`);
  const books = await getPublishedBooks();
  const book = books.find((item) => item.slug === slug);
  if (!book) return [];

  return books
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      book: item,
      score:
        Number(item.theme === book.theme) +
        Number(item.ageGroup === book.ageGroup) +
        (item.occasions ?? []).filter((occasion) =>
          (book.occasions ?? []).includes(occasion),
        ).length,
    }))
    .filter((item) => item.score > 0)
    .sort(
      (first, second) =>
        second.score - first.score ||
        Number(second.book.featured) - Number(first.book.featured),
    )
    .slice(0, 4)
    .map(({ book: relatedBook }) => relatedBook);
}

export async function getSearchResults(query) {
  "use cache";
  cacheLife("hours");
  cacheTag("books");
  const normalizedQuery = String(query ?? "").trim();
  if (!normalizedQuery) return [];

  const books = await getPublishedBooks();
  return books.filter((book) => matchesBookSearch(book, normalizedQuery));
}
