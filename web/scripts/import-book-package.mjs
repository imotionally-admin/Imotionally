import { createHash } from "node:crypto";
import { access, copyFile, mkdir, readFile, realpath, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BookPackageManifestSchema } from "../src/lib/schema/bookPackage.js";
import { getExpectedArtFiles } from "../src/lib/personalization/variants.js";

const [packageArgument] = process.argv.slice(2);
if (!packageArgument) {
  throw new Error("Usage: node scripts/import-book-package.mjs <package-directory>");
}

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const storefrontRoot = path.resolve(scriptDirectory, "..");
const packageRoot = path.resolve(packageArgument);
const packageRealRoot = await realpath(packageRoot);

function resolvePackagePath(relative) {
  if (
    typeof relative !== "string" ||
    !relative ||
    path.isAbsolute(relative) ||
    relative.split(/[\\/]+/).includes("..")
  ) {
    throw new Error(`Package path is invalid: ${relative}`);
  }
  return path.resolve(packageRoot, relative);
}

async function packageFile(relative) {
  const file = resolvePackagePath(relative);
  const actual = await realpath(file);
  if (!actual.startsWith(`${packageRealRoot}${path.sep}`)) {
    throw new Error(`Package file escapes package root: ${relative}`);
  }
  if (!(await stat(actual)).isFile()) {
    throw new Error(`Package entry is not a file: ${relative}`);
  }
  return actual;
}

async function allFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Package must not contain symbolic links: ${relative}`);
    if (entry.isDirectory()) {
      files.push(...(await allFiles(path.join(directory, entry.name), relative)));
    } else if (entry.isFile()) {
      files.push(relative);
    }
  }
  return files;
}

const manifestPath = await packageFile("manifest.json");
const rawManifest = JSON.parse(await readFile(manifestPath, "utf8"));
const manifest = BookPackageManifestSchema.parse(rawManifest);
const files = await allFiles(packageRoot);
const fileSet = new Set(files);
const checksumPath = path.join(packageRoot, "checksums.json");
await access(checksumPath);
const checksums = JSON.parse(await readFile(checksumPath, "utf8"));
const checkable = files.filter((file) => file !== "checksums.json");
for (const relative of checkable) {
  const expected = checksums[relative];
  if (!/^[a-f0-9]{64}$/i.test(expected ?? "")) {
    throw new Error(`Package file has no SHA-256 checksum: ${relative}`);
  }
  const actual = createHash("sha256")
    .update(await readFile(await packageFile(relative)))
    .digest("hex");
  if (actual !== expected.toLowerCase()) {
    throw new Error(`Package checksum does not match: ${relative}`);
  }
}
for (const [relative] of Object.entries(checksums)) {
  if (!files.includes(relative) || relative === "checksums.json") {
    throw new Error(`Checksum references an invalid package path: ${relative}`);
  }
  const expectedFiles = [
    manifest.book.coverImage,
    ...manifest.book.galleryImages.map(({ src }) => src),
    ...manifest.fonts.flatMap((font) => [font.web, font.print].filter(Boolean)),
    ...getExpectedArtFiles(manifest),
  ];
  for (const relative of expectedFiles) {
    if (!fileSet.has(relative)) {
      throw new Error(`Required package file is missing: ${relative}`);
    }
  }
  const contentAssets = Object.fromEntries(
    Object.entries(checksums)
      .filter(
        ([relative]) =>
          relative !== "manifest.json" &&
          relative !== "report/validation.json",
      )
      .sort(([first], [second]) => (first < second ? -1 : first > second ? 1 : 0)),
  );
  const contentHash = createHash("sha256")
    .update(
      JSON.stringify({
        ...rawManifest,
        build: {
          builderVersion: rawManifest.build.builderVersion,
          version: rawManifest.build.version,
        },
        assets: contentAssets,
      }),
    )
    .digest("hex");
  if (contentHash !== manifest.build.contentHash.toLowerCase()) {
    throw new Error("Book package content hash does not match its manifest.");
  }
}

const slug = manifest.book.slug;
const contentDestination = path.join(
  storefrontRoot,
  "src",
  "content",
  "books",
  slug,
);
const versionDirectory = `v${manifest.build.version}`;
const publicDestination = path.join(
  storefrontRoot,
  "public",
  "books",
  slug,
  versionDirectory,
);
const privateDestination = path.join(
  storefrontRoot,
  "private-assets",
  slug,
  versionDirectory,
);
const versionManifestPath = path.join(
  contentDestination,
  "versions",
  versionDirectory,
  "manifest.json",
);
let currentManifest;
try {
  currentManifest = JSON.parse(
    await readFile(path.join(contentDestination, "manifest.json"), "utf8"),
  );
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const isHistoricalVersion =
  currentManifest?.build?.version > manifest.build.version;
try {
  const versionManifest = JSON.parse(await readFile(versionManifestPath, "utf8"));
  if (versionManifest.build.contentHash !== manifest.build.contentHash) {
    throw new Error(`Package version ${versionDirectory} already exists with different content.`);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
await mkdir(contentDestination, { recursive: true });
await mkdir(publicDestination, { recursive: true });
await mkdir(path.dirname(versionManifestPath), { recursive: true });

for (const relative of files) {
  if (relative.startsWith("art/preview/")) {
    const targetRelative = relative;
    const source = await packageFile(relative);
    const target = path.join(publicDestination, targetRelative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
  } else if (relative.startsWith("covers/") || relative.startsWith("fonts/")) {
    const source = await packageFile(relative);
    const target = path.join(publicDestination, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
  } else if (relative.startsWith("art/print/")) {
    const targetRelative = relative.slice("art/print/".length);
    const source = await packageFile(relative);
    const target = path.join(privateDestination, targetRelative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
  }
}

if (!isHistoricalVersion) {
  await copyFile(
    manifestPath,
    path.join(contentDestination, "manifest.json"),
  );
}
await copyFile(manifestPath, versionManifestPath);
process.stdout.write(
  `Imported ${slug} v${manifest.build.version}${isHistoricalVersion ? " as an archived version" : ""} into ${path.relative(storefrontRoot, contentDestination)}.\n`,
);
