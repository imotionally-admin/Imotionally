import Accordion from "@/components/ui/Accordian";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import styles from "./ContentPage.module.css";

function getFaqStructuredData(page) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export default function ContentPage({ slug, page }) {
  const faqJsonLd =
    page.faqs && JSON.stringify(getFaqStructuredData(page)).replace(/</g, "\\u003c");

  return (
    <article className={`section ${styles.page}`}>
      {faqJsonLd ? (
        <script type="application/ld+json">{faqJsonLd}</script>
      ) : null}
      <div className={`container container--narrow ${styles.content}`}>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: page.title },
          ]}
        />
        <header className={styles.header}>
          <p className={styles.eyebrow}>Imotionally</p>
          <h1>
            <strong className="hl">{page.title}</strong>
          </h1>
          <p className="lead">{page.description}</p>
        </header>

        {page.draftNotice ? (
          <p className={styles.notice} role="note">
            This page contains placeholder copy and must be reviewed before
            launch.
          </p>
        ) : null}

        {page.faqs ? (
          <Accordion items={page.faqs} />
        ) : (
          <div className={styles.sections}>
            {page.sections.map((section) => (
              <section key={section.heading} aria-labelledby={`${slug}-${section.heading}`}>
                <h2 id={`${slug}-${section.heading}`}>{section.heading}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
        )}

        {page.actionPending ? (
          <p className={styles.pending} role="status">
            This action is not available yet.
          </p>
        ) : null}
      </div>
    </article>
  );
}
