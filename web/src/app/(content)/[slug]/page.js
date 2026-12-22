import { notFound } from "next/navigation";
import ContentPage from "@/components/content/ContentPage";
import { getContentPage, getContentSlugs } from "@/lib/data/content";

export async function generateStaticParams() {
  return getContentSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getContentPage(slug);
  if (!page) return {};

  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${slug}` },
    robots: page.robots,
  };
}

export default async function ContentRoute({ params }) {
  const { slug } = await params;
  const page = await getContentPage(slug);
  if (!page) notFound();

  return <ContentPage slug={slug} page={page} />;
}
