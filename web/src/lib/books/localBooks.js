import SARA_BOOK from "@/content/books/sara-and-the-little-fairy/book";
import { normalizeBook } from "./normalizeBook";

export function getLocalBooks() {
  return [SARA_BOOK].map(normalizeBook);
}
