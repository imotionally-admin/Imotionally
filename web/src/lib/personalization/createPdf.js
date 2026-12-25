export async function downloadPersonalizedPdf({
  book,
  name,
  dedication,
  sender,
  characters,
  coverCharacterId,
  coverColorId,
  selection,
}) {
  const normalizedCharacters =
    characters ??
    book.characters.map((character, index) => ({
      id: character.id,
      name: index === 0 ? name : "",
      appearanceChoices:
        index === 0 ? selection.appearanceChoices ?? selection : {},
    }));
  const response = await fetch(`/api/books/${book.slug}/pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      characters: normalizedCharacters,
      bookVersion: book.build.version,
      contentHash: book.build.contentHash,
      coverCharacterId: coverCharacterId ?? book.characters[0].id,
      coverColorId: coverColorId ?? book.coverColors[0].id,
      dedication,
      sender,
    }),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error || "The personalized PDF could not be created.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
  link.href = url;
  link.download = `${book.slug}-${safeName || "personalized"}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
