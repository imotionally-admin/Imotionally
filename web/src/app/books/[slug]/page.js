import { Suspense } from "react";
import { notFound } from "next/navigation";
import BookDetail from "@/components/books/BookDetail";
import {
  getBookBySlug,
  getPublishedBooks,
  getRelatedBooks,
} from "@/lib/data/books";

export async function generateStaticParams() {
  const books = await getPublishedBooks();
  return books.map((book) => ({ slug: book.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const book = await getBookBySlug(slug);
  if (!book) return {};

  const canonical = `/books/${book.slug}`;
  return {
    title: book.title,
    description: book.description,
    alternates: { canonical },
    openGraph: {
      title: book.title,
      description: book.description,
      url: canonical,
      images: book.coverImage ? [book.coverImage] : undefined,
      type: "website",
    },
  };
}

export default function BookPage({ params }) {
  return (
    <Suspense fallback={null}>
      <BookPageContent params={params} />
    </Suspense>
  );
}

async function BookPageContent({ params }) {
  const { slug } = await params;
  const book = await getBookBySlug(slug);

  if (!book) {
    notFound();
  }

  const relatedBooks = await getRelatedBooks(slug);
  return <BookDetail book={book} relatedBooks={relatedBooks} />;
}
