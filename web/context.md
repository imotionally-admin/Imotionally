# Storefront and book-package context

## Routes

- Storefront: `/`, `/books`, `/books/[slug]`, `/books/[slug]/personalize`, and `/search`.
- Cart and purchase: `/cart`, `/checkout`, `/order/[orderId]`, and `/track-order`.
- Authentication and account: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/session-expired`, `/account`, and `/account/orders`.
- Content and system: `/about`, `/contact`, `/faq`, `/shipping-returns`, `/refund-cancellation`, `/privacy-policy`, `/terms`, `/unsubscribe`, the custom not-found page, and error/loading states.
- SEO: `/sitemap.xml` and `/robots.txt`.

## Book data and asset decisions

- Public book data comes from validated manifests under `src/content/books/<slug>/manifest.json`; older versions are retained under `versions/vN/manifest.json`.
- Storefront rendering normalizes manifests into the existing catalog and personalization view shape. Formats, cover colors, character choices, variants, name rules, story copy, and page text placements are package-driven.
- Public previews, covers, and fonts use `/books/<slug>/vN/` paths and immutable caching. Print masters are versioned under ignored `private-assets/<slug>/vN/`; they are used only by the server-side PDF generator.
- Cart lines record package version and content hash. The server revalidates availability, format/color options, personalization, and prices before checkout.
- The local builder lives in the sibling `imotionally-book-builder` repository. Local import is supported; Firebase publishing remains an explicit unconfigured stub.
- The local builder is a separate project at `http://127.0.0.1:4177/?project=sara-and-the-little-fairy`. Sara now has an editable workspace project and generated previews for drag/drop text-line positioning.

## Copy and production values still needed

- Confirm final prices and descriptions for each format, cover-color names, and any additional book metadata.
- Supply final shipping/fulfillment timing, GST treatment, refund/cancellation policy, privacy/terms language, contact details, and production announcement copy.
- Review the sample story copy and personalization text for editorial approval. Provide package projects and licensed web/print font files for any additional titles.
- Configure production payment, Firebase, email, and hosting settings separately; the local book importer does not configure those services.

## Assumptions

- Sara's existing story copy and artwork remain the sample source. `layer-cut` and `bob` currently map to the same H1 art, so only Bob is offered.
- Book art, uploaded font files, and print masters are generated/provisioned locally and are not committed. A deployment pipeline must provision the versioned public and private asset directories.
- The server-generated digital PDF uses print masters and vector text; if a print font is not packaged, it falls back to a built-in PDF serif font.
- Package versions are immutable. Re-importing the same version with a different content hash is rejected; historical packages can be archived without replacing the current manifest.
