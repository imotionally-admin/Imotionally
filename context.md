# Imotionally storefront implementation context

## Phase 1 status

Implemented the system-page and shared-component foundation:

- Custom not-found page with a book search form and links to Home and Books.
- Route-level and global error boundaries with retry actions.
- Global, catalogue, and book-detail loading skeletons.
- Config-controlled maintenance screen.
- Config-controlled, dismissible announcement bar.
- Cookie consent choices for essential storage and optional analytics.
- Breadcrumbs component that renders BreadcrumbList JSON-LD.
- Session-expired page.

## Phase 2 status

Completed the catalogue and product-detail increment:

- `/books` supports URL-backed age, theme, and occasion filters, sorting,
  result counts, empty states, and a keyboard-operable mobile filter drawer.
- `/search` supports query-based book search, empty results, and loading UI.
- Search is entered from the global header search panel.
- Search terms match across titles, descriptions, age ranges, themes,
  recipients, and occasions.
- Book detail pages include a gallery, per-format INR prices, quantity
  selection carried into the personalization draft, related books, Product
  JSON-LD, and canonical/Open Graph metadata.
- Book formats and cover colours now share their values through
  `src/lib/data/bookOptions.js`.

Existing public routes retained: `/`, `/books`, `/books/[slug]`, and
`/books/[slug]/personalize`. Added `/session-expired` and `/search`.

## Phase 7 and SEO foundation

- Added static content routes for `/about`, `/contact`, `/faq`,
  `/shipping-returns`, `/refund-cancellation`, `/privacy-policy`, `/terms`, and
  `/unsubscribe`, using cached content data and canonical metadata.
- Added FAQPage JSON-LD, a generated sitemap, robots rules, and site-wide
  Organization JSON-LD.
- Contact submission and unsubscribe actions are intentionally marked
  unavailable until their callable/email-provider integrations are configured.
- Shipping, returns, refund, privacy, and terms pages contain explicit
  placeholder notices and require approved legal and operational copy.

## Decisions and assumptions

- Maintenance mode is controlled by the server-only `MAINTENANCE_MODE=true`
  environment variable.
- Announcement content, enabled state, and version can be set with
  `NEXT_PUBLIC_ANNOUNCEMENT_TEXT`, `NEXT_PUBLIC_ANNOUNCEMENT_ENABLED`, and
  `NEXT_PUBLIC_ANNOUNCEMENT_VERSION`. Dismissal is kept for the browser session.
- Cookie choices are stored under the versioned
  `imotionally-cookie-consent-v1` local-storage key. Analytics consent is
  announced through `imotionally:analytics-consent`; no analytics vendor is
  configured yet.
- The announcement currently uses the requested sample message until shipping
  and promotion copy is finalized.
- Book-format prices are shared placeholder data for the current local catalogue;
  move them to each book record when per-book pricing is introduced.
- `NEXT_PUBLIC_SITE_URL` must be set to the canonical production origin for
  absolute sitemap and structured-data URLs.

## Copy and functionality still to supply

- Confirm real shipping timing, promotion eligibility, and coupon terms.
- Supply approved maintenance, error, and 404 copy if it differs from the
  placeholders.
- `dynamicParams` remains enabled by Next.js default for book slugs; explicitly
  exporting the setting is incompatible with this repository's
  `cacheComponents` configuration.
- Auth, cart, checkout/order, account, contact/unsubscribe integrations,
  security headers/cache audit, and end-to-end QA phases are not implemented.
