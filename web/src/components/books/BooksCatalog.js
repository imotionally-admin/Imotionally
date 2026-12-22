"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BookCard from "@/components/books/BookCard";
import { matchesBookSearch } from "@/lib/books/searchBooks";
import { AUDIENCES, OCCASIONS } from "@/lib/content/home";
import styles from "./BooksCatalog.module.css";

const INITIAL_VISIBLE_BOOKS = 9;
const DESKTOP_FILTERS_QUERY = "(min-width: 56em)";
const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "relevance", label: "Most relevant" },
  { value: "price-ascending", label: "Price: low to high" },
  { value: "price-descending", label: "Price: high to low" },
  { value: "title", label: "Name" },
];
const FILTER_GROUPS = [
  {
    key: "age",
    label: "By Age",
    field: "ageGroup",
    values: null,
  },
  {
    key: "theme",
    label: "By Theme",
    field: "theme",
    values: null,
  },
  {
    key: "occasion",
    label: "By Occasion",
    field: "occasions",
    values: OCCASIONS.map(({ label }) => label),
  },
  {
    key: "recipient",
    label: "By Recipient",
    field: "recipients",
    values: AUDIENCES.map(({ label }) => label),
  },
];

const EMPTY_FILTERS = Object.fromEntries(
  FILTER_GROUPS.map(({ key }) => [key, []]),
);

function readFilters(params) {
  return Object.fromEntries(
    FILTER_GROUPS.map(({ key }) => [key, params.getAll(key)]),
  );
}

export default function BooksCatalog({ books }) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  return (
    <BooksCatalogContent
      key={queryString}
      books={books}
      queryString={queryString}
    />
  );
}

function BooksCatalogContent({ books, queryString }) {
  const router = useRouter();
  const pathname = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [collapsedFilterGroups, setCollapsedFilterGroups] = useState({});
  const params = new URLSearchParams(queryString);
  const [filters, setFilters] = useState(() => readFilters(params));
  const [draftFilters, setDraftFilters] = useState(() => readFilters(params));
  const [sortBy, setSortBy] = useState(() =>
    SORT_OPTIONS.some((option) => option.value === params.get("sort"))
      ? params.get("sort")
      : "featured",
  );
  const searchQuery = params.get("q") ?? "";
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_BOOKS);
  const filterRef = useRef(null);
  const filterDialogRef = useRef(null);
  const filterToggleRef = useRef(null);
  const sortRef = useRef(null);

  useEffect(() => {
    function closeOpenMenus(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFiltersOpen(false);
      }
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setSortMenuOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setFiltersOpen(false);
        setSortMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOpenMenus);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOpenMenus);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!filtersOpen && !sortMenuOpen) return;

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [filtersOpen, sortMenuOpen]);

  useEffect(() => {
    if (!filtersOpen || !filterDialogRef.current) return undefined;

    const dialog = filterDialogRef.current;
    const filterToggle = filterToggleRef.current;
    const focusable = dialog.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), [href], select:not(:disabled)',
    );
    focusable[0]?.focus();

    function trapFocus(event) {
      if (event.key !== "Tab") return;
      const currentFocusable = dialog.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), [href], select:not(:disabled)',
      );
      if (!currentFocusable.length) return;

      const first = currentFocusable[0];
      const last = currentFocusable[currentFocusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      filterToggle?.focus();
    };
  }, [filtersOpen]);

  const filterGroups = useMemo(
    () =>
      FILTER_GROUPS.map((group) => ({
        ...group,
        values:
          group.values ??
          [
            ...new Set(
              books
                .flatMap((book) =>
                  Array.isArray(book[group.field])
                    ? book[group.field]
                    : [book[group.field]],
                )
                .filter(Boolean),
            ),
          ].sort((first, second) => first.localeCompare(second)),
      })),
    [books],
  );

  const filteredBooks = useMemo(() => {
    const matchesFilters = books.filter(
      (book) =>
        matchesBookSearch(book, searchQuery) &&
        filterGroups.every((group) => {
          const selected = filters[group.key];
          const value = book[group.field];
          return (
            selected.length === 0 ||
            (Array.isArray(value)
              ? selected.some((filter) => value.includes(filter))
              : selected.includes(value))
          );
        }),
    );

    if (sortBy === "price-ascending") {
      return [...matchesFilters].sort((first, second) => first.priceFrom - second.priceFrom);
    }

    if (sortBy === "price-descending") {
      return [...matchesFilters].sort((first, second) => second.priceFrom - first.priceFrom);
    }

    if (sortBy === "title") {
      return [...matchesFilters].sort((first, second) => first.title.localeCompare(second.title));
    }

    if (sortBy === "featured") {
      return [...matchesFilters].sort(
        (first, second) => Number(second.featured) - Number(first.featured),
      );
    }

    if (sortBy === "relevance") {
      const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
      return [...matchesFilters].sort(
        (first, second) =>
          Number(second.title.toLocaleLowerCase().includes(normalizedQuery)) -
          Number(first.title.toLocaleLowerCase().includes(normalizedQuery)) ||
          Number(second.featured) - Number(first.featured),
      );
    }

    return matchesFilters;
  }, [books, filterGroups, filters, searchQuery, sortBy]);

  function navigateWith(nextFilters, nextSort = sortBy) {
    const nextParams = new URLSearchParams(queryString);
    FILTER_GROUPS.forEach(({ key }) => nextParams.delete(key));
    FILTER_GROUPS.forEach(({ key }) => {
      nextFilters[key].forEach((value) => nextParams.append(key, value));
    });

    if (nextSort === "featured") nextParams.delete("sort");
    else nextParams.set("sort", nextSort);

    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function toggleFilter(group, value) {
    const selected = new Set(draftFilters[group]);
    if (selected.has(value)) selected.delete(value);
    else selected.add(value);

    const nextFilters = { ...draftFilters, [group]: [...selected] };
    setDraftFilters(nextFilters);

    if (window.matchMedia(DESKTOP_FILTERS_QUERY).matches) {
      setFilters(nextFilters);
      setVisibleCount(INITIAL_VISIBLE_BOOKS);
      navigateWith(nextFilters);
    }
  }

  function clearFilters() {
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setVisibleCount(INITIAL_VISIBLE_BOOKS);
    navigateWith(EMPTY_FILTERS);
  }

  function applyFilters() {
    setFilters(draftFilters);
    setVisibleCount(INITIAL_VISIBLE_BOOKS);
    setFiltersOpen(false);
    navigateWith(draftFilters);
  }

  function toggleFilterGroup(group) {
    setCollapsedFilterGroups((current) => ({
      ...current,
      [group]: !current[group],
    }));
  }

  function loadMoreBooks() {
    setVisibleCount((count) => Math.min(count + INITIAL_VISIBLE_BOOKS, filteredBooks.length));
  }

  function renderFilterGroup(group, mobile = false) {
    const collapsed = mobile && collapsedFilterGroups[group.key];
    const optionsId = `mobile-filter-options-${group.key}`;

    return (
      <fieldset key={group.key} className={styles.filterGroup}>
        <legend className={styles.filterTitle}>
          {mobile ? (
            <button
              ref={filterToggleRef}
              type="button"
              className={styles.filterGroupToggle}
              aria-expanded={!collapsed}
              aria-controls={optionsId}
              onClick={() => toggleFilterGroup(group.key)}
            >
              <span>{group.label}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 15 6-6 6 6" />
              </svg>
            </button>
          ) : (
            group.label
          )}
        </legend>
        <ul
          id={mobile ? optionsId : undefined}
          role="list"
          className={`${styles.filterOptions} ${collapsed ? styles.filterOptionsCollapsed : ""}`}
        >
          {group.values.map((value) => (
            <li key={value}>
              <label className={styles.filterOption}>
                <input
                  type="checkbox"
                  checked={draftFilters[group.key].includes(value)}
                  onChange={() => toggleFilter(group.key, value)}
                />
                <span>{value}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
    );
  }

  const visibleBooks = filteredBooks.slice(0, visibleCount);
  const hasActiveFilters = Object.values(filters).some((selected) => selected.length > 0);

  return (
    <section className={`section ${styles.section}`} aria-labelledby="books-title">
      <div className="container">
        <h1 id="books-title" className={styles.title}>
          <strong className="hl">Our Books</strong>
        </h1>
        <p className={styles.p}>Books for all ages and every occasion</p>

        <div className={styles.catalog}>
          <aside ref={filterRef} className={styles.filters} aria-label="Filter books">
            <button
              type="button"
              className={styles.filterToggle}
              aria-expanded={filtersOpen}
              aria-controls="book-catalog-filters"
              onClick={() => {
                setSortMenuOpen(false);
                setFiltersOpen((open) => !open);
              }}
            >
              <span className={styles.filterIcon}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 4h18l-7 8v7l-4 2v-9L3 4Z" />
                </svg>
                {hasActiveFilters && <span className={styles.filterActiveIndicator} aria-hidden="true" />}
              </span>
              <span>Filter</span>
            </button>

            <button
              type="button"
              className={`${styles.mobileScrim} ${filtersOpen ? styles.mobileScrimOpen : ""}`}
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              tabIndex={filtersOpen ? 0 : -1}
            />

            <div
              ref={filterDialogRef}
              id="book-catalog-filters"
              role={filtersOpen ? "dialog" : undefined}
              aria-modal={filtersOpen ? true : undefined}
              aria-labelledby={filtersOpen ? "book-filter-heading" : undefined}
              className={`${styles.filterContent} ${filtersOpen ? styles.filterContentOpen : ""}`}
            >
              <div className={styles.filterHeader}>
                <h2 id="book-filter-heading" className={styles.filterHeading}>
                  Filters
                </h2>
                <div className={styles.filterHeaderActions}>
                  <button type="button" className={styles.clearButton} onClick={clearFilters}>
                    Clear filters
                  </button>
                  <button
                    type="button"
                    className={styles.filterCollapseButton}
                    aria-label="Collapse filters"
                    onClick={() => setFiltersOpen(false)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className={styles.desktopFilterGroups}>
                {filterGroups.map((group) => renderFilterGroup(group))}
              </div>

              <div className={styles.mobileFilterGroups}>
                {filterGroups.map((group) => renderFilterGroup(group, true))}
              </div>

              <button type="button" className={styles.applyButton} onClick={applyFilters}>
                Apply
              </button>
            </div>
          </aside>

          <div className={styles.catalogContent}>
            <div className={styles.toolbar}>
              <label className={styles.sortControl}>
                <span>Sort by</span>
                <span className={styles.sortSelect}>
                  <select
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value);
                      navigateWith(filters, event.target.value);
                    }}
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </label>
              <div ref={sortRef} className={styles.mobileSort}>
                <button
                  type="button"
                  className={styles.mobileSortToggle}
                  aria-expanded={sortMenuOpen}
                  aria-controls="book-catalog-sort-options"
                  onClick={() => {
                    setFiltersOpen(false);
                    setSortMenuOpen((open) => !open);
                  }}
                >
                  <span>Sort by</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`${styles.mobileScrim} ${sortMenuOpen ? styles.mobileScrimOpen : ""}`}
                  onClick={() => setSortMenuOpen(false)}
                  aria-label="Close sort options"
                  tabIndex={sortMenuOpen ? 0 : -1}
                />
                <div
                  id="book-catalog-sort-options"
                  className={`${styles.sortMenu} ${sortMenuOpen ? styles.sortMenuOpen : ""}`}
                  role="group"
                  aria-label="Sort options"
                >
                  <div className={styles.sortMenuHeader}>
                    <span>Sort by:</span>
                    <button
                      type="button"
                      className={styles.sortMenuClose}
                      onClick={() => setSortMenuOpen(false)}
                      aria-label="Close sort options"
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={sortBy === option.value}
                      onClick={() => {
                        setSortBy(option.value);
                        setSortMenuOpen(false);
                        navigateWith(filters, option.value);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.results}>
              <p className={styles.resultCount} aria-live="polite">
                {filteredBooks.length}{" "}
                {filteredBooks.length === 1 ? "book" : "books"} found
              </p>
              {visibleBooks.length > 0 ? (
                <ul role="list" className={styles.grid}>
                  {visibleBooks.map((book, index) => (
                    <li key={book.id}>
                      <BookCard book={book} loading={index === 0 ? "eager" : "lazy"} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className={styles.emptyState} role="status">
                  <p>No books match your search and filters.</p>
                  <p>Try a different search or clear the selected filters.</p>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      className={styles.clearResults}
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  ) : null}
                  {searchQuery ? <Link href="/books">Clear search</Link> : null}
                </div>
              )}

              {visibleBooks.length === INITIAL_VISIBLE_BOOKS && visibleBooks.length < filteredBooks.length && (
                <button
                  type="button"
                  className={styles.viewMore}
                  onClick={loadMoreBooks}
                >
                  Load more
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
