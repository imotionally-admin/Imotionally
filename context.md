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

Existing public routes retained: `/`, `/books`, `/books/[slug]`, and
`/books/[slug]/personalize`. Added `/session-expired`.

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

## Copy and functionality still to supply

- Confirm real shipping timing, promotion eligibility, and coupon terms.
- Supply approved maintenance, error, and 404 copy if it differs from the
  placeholders.
- The catalogue search form currently targets `/books`; full search behavior
  and `/search` are part of the catalogue phase.
- The remaining catalogue, auth, cart, checkout/order, account, content, SEO,
  security-header, cache-audit, and end-to-end QA phases are not implemented.
