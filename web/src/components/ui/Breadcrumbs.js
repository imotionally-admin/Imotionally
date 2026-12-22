import Link from "next/link";
import styles from "./Breadcrumbs.module.css";

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default function Breadcrumbs({ items }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href
        ? {
            item: new URL(
              item.href,
              process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            ).toString(),
          }
        : {}),
    })),
  };

  return (
    <>
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
        <ol>
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`}>
              {item.href && index !== items.length - 1 ? (
                <Link href={item.href}>{item.label}</Link>
              ) : (
                <span aria-current="page">{item.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <script type="application/ld+json">
        {jsonForScript(structuredData)}
      </script>
    </>
  );
}
