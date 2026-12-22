import { getCanvasSize, getTextPlacement } from "../personalization/render";

/**
 * Local book modules and future Firestore documents should share this shape.
 *
 * Firestore later:
 *   books/{bookId}                 catalog + artwork + characters
 *   books/{bookId}.textPlacement   client point canvas, defaults, page line boxes
 *   orders/{orderId}               selection, names, payment (not used yet)
 *
 * Keep personalization math on `textPlacement` in points. Render code maps
 * those points onto whatever pixel size the artwork actually is.
 */
export function normalizeBook(record) {
  if (!record?.slug) {
    throw new Error("Book record is missing a slug.");
  }

  const textPlacement = getTextPlacement(record);

  return {
    ...record,
    textPlacement: {
      ...textPlacement,
      canvas: getCanvasSize(textPlacement.canvas),
      pages: (textPlacement.pages ?? []).map((page) => ({
        ...page,
        canvas: page.canvas ? getCanvasSize(page.canvas) : undefined,
        lines: page.lines ?? [],
      })),
    },
  };
}
