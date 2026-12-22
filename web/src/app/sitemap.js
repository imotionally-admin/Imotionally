import { getPublishedBooks } from "@/lib/data/books";
import { getContentSlugs } from "@/lib/data/content";

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const books = await getPublishedBooks();
  const contentSlugs = getContentSlugs().filter(
    (slug) => slug !== "unsubscribe",
  );

  return [
    {
      url: new URL("/", siteUrl).toString(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: new URL("/books", siteUrl).toString(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...books.map((book) => ({
      url: new URL(`/books/${book.slug}`, siteUrl).toString(),
      changeFrequency: "weekly",
      priority: book.featured ? 0.8 : 0.7,
    })),
    ...contentSlugs.map((slug) => ({
      url: new URL(`/${slug}`, siteUrl).toString(),
      changeFrequency: "monthly",
      priority: slug === "faq" ? 0.6 : 0.4,
    })),
  ];
}
