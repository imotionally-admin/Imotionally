import "server-only";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BookPackageManifestSchema } from "@/lib/schema/bookPackage";
import { normalizeBookPackage } from "./normalizeBook";

const BOOKS_DIRECTORY = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../content/books",
);

function loadBooks() {
  return readdirSync(BOOKS_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const manifestPath = path.join(BOOKS_DIRECTORY, entry.name, "manifest.json");
      if (!existsSync(manifestPath)) return [];
      const manifest = BookPackageManifestSchema.parse(
        JSON.parse(readFileSync(manifestPath, "utf8")),
      );
      if (manifest.book.slug !== entry.name) {
        throw new Error(`Book manifest slug does not match its directory: ${entry.name}`);
      }
      return [normalizeBookPackage(manifest)];
    });
}

function readManifest(slug, version) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) {
    return null;
  }
  const relativePath =
    version === undefined
      ? path.join(slug, "manifest.json")
      : path.join(slug, "versions", `v${version}`, "manifest.json");
  const manifestPath = path.join(BOOKS_DIRECTORY, relativePath);
  if (!existsSync(manifestPath)) return null;
  const manifest = BookPackageManifestSchema.parse(
    JSON.parse(readFileSync(manifestPath, "utf8")),
  );
  if (manifest.book.slug !== slug) {
    throw new Error(`Book manifest slug does not match its directory: ${slug}`);
  }
  if (version !== undefined && manifest.build.version !== version) {
    throw new Error(`Book manifest version does not match its directory: ${slug} v${version}.`);
  }
  return normalizeBookPackage(manifest);
}

export function getAllBookManifests() {
  return loadBooks();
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
    formats: book.formats,
  }));
}

export function getBookManifest(slug, version) {
  return readManifest(slug, version);
}

export function getPersonalizableBookSlugs() {
  return loadBooks().filter((book) => book.published).map((book) => book.slug);
}
