import { getBookManifest } from "@/lib/books/repository";
import { isCartLine } from "@/lib/cart/cartLine";

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    !Array.isArray(payload.lines) ||
    payload.lines.length > 100 ||
    !payload.lines.every(isCartLine)
  ) {
    return Response.json({ error: "Cart lines are invalid." }, { status: 400 });
  }

  const items = payload.lines.map((line) => {
    const book = getBookManifest(line.slug);
    const format = book?.formats.find((item) => item.id === line.format);
    const coverColor = book?.coverColors.find(
      (item) => item.id === line.coverColor,
    );
    const contentMatches =
      line.bookVersion === book?.build.version &&
      line.contentHash === book?.build.contentHash;
    const available = Boolean(
      book?.published &&
        book.id === line.bookId &&
        format &&
        coverColor &&
        contentMatches,
    );

    return {
      lineId: line.lineId,
      slug: line.slug,
      available,
      pricePaise: available ? format.price : null,
      book: book
        ? {
            id: book.id,
            title: book.title,
            description: book.description,
            ageGroup: book.ageGroup,
            coverImage: book.coverImage,
            formats: book.formats,
            bookVersion: book.build.version,
            contentHash: book.build.contentHash,
          }
        : null,
    };
  });

  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
