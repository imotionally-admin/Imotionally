import { Suspense } from "react";
import SearchResults from "@/components/books/SearchResults";
import { getSearchResults } from "@/lib/data/books";
import SearchLoading from "./loading";

export const metadata = {
  title: "Search books",
  description: "Find a personalized Imotionally storybook.",
  alternates: { canonical: "/search" },
};

export default function SearchPage({ searchParams }) {
  return (
    <Suspense fallback={<SearchLoading />}>
      <SearchPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchPageContent({ searchParams }) {
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q.trim() : "";
  const books = await getSearchResults(query);
  return <SearchResults query={query} books={books} />;
}
