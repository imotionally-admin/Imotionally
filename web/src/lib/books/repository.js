import { getLocalBooks } from "./localBooks";

function loadBooks() {
  return getLocalBooks();
}

export function getCatalogBooks() {
  return loadBooks().map((book) => ({
    id: book.id,
    slug: book.slug,
    title: book.title,
    description: book.description,
    ageGroup: book.ageGroup,
    recipients: book.recipients,
    theme: book.theme,
    occasions: book.occasions,
    priceFrom: book.priceFrom,
    coverImage: book.coverImage,
    galleryImages: book.galleryImages,
    featured: book.featured,
    published: book.published,
  }));
}

export function getBookManifest(slug) {
  return loadBooks().find((book) => book.slug === slug) ?? null;
}

export function getPersonalizableBookSlugs() {
  return loadBooks().map((book) => book.slug);
}
