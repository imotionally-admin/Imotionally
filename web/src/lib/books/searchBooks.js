function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function matchesBookSearch(book, query) {
  const searchTerms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (searchTerms.length === 0) return true;

  const searchableText = normalizeText(
    [
      book.title,
      book.description,
      book.ageGroup,
      book.theme,
      ...(book.recipients ?? []),
      ...(book.occasions ?? []),
    ].join(" "),
  );

  return searchTerms.every((term) => searchableText.includes(term));
}
