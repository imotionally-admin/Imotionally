import { cacheLife, cacheTag } from "next/cache";

const LOREM_IPSUM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

export const CONTENT_PAGES = {
  about: {
    title: "About Imotionally",
    description:
      "Stories made personal, for the people who make every day meaningful.",
    sections: [
      { heading: "Our story", body: LOREM_IPSUM },
      { heading: "Made personal", body: LOREM_IPSUM },
      { heading: "Made with care", body: LOREM_IPSUM },
    ],
  },
  contact: {
    title: "Contact us",
    description: "We’re here to help with your story and your order.",
    sections: [
      {
        heading: "Get in touch",
        body: LOREM_IPSUM,
      },
    ],
    actionPending: true,
  },
  faq: {
    title: "Frequently asked questions",
    description: "A few answers to help you create your personalized story.",
    faqs: [
      {
        id: "personalize",
        question: "How do I personalize a book?",
        answer:
          "Choose a book and follow the personalization steps to enter a name, choose character details, select a format, and add a dedication.",
      },
      {
        id: "formats",
        question: "Which book formats are available?",
        answer: LOREM_IPSUM,
      },
      {
        id: "delivery",
        question: "How long does delivery take?",
        answer: LOREM_IPSUM,
      },
      {
        id: "preview",
        question: "Can I preview my personalized story?",
        answer:
          "You can review the personalized story during the creation flow before placing an order.",
      },
      {
        id: "support",
        question: "How can I get help with an order?",
        answer: LOREM_IPSUM,
      },
    ],
  },
  "shipping-returns": {
    title: "Shipping & returns",
    description: "Information about delivery, returns, and order support.",
    draftNotice: true,
    sections: [
      { heading: "Shipping", body: LOREM_IPSUM },
      { heading: "Returns", body: LOREM_IPSUM },
      { heading: "Need help?", body: LOREM_IPSUM },
    ],
  },
  "refund-cancellation": {
    title: "Refunds & cancellations",
    description: "Information about cancellations and refund requests.",
    draftNotice: true,
    sections: [
      { heading: "Cancellations", body: LOREM_IPSUM },
      { heading: "Refunds", body: LOREM_IPSUM },
      { heading: "Contact", body: LOREM_IPSUM },
    ],
  },
  "privacy-policy": {
    title: "Privacy policy",
    description: "How Imotionally handles information and privacy choices.",
    draftNotice: true,
    sections: [
      { heading: "Information we collect", body: LOREM_IPSUM },
      { heading: "How information is used", body: LOREM_IPSUM },
      { heading: "Your choices", body: LOREM_IPSUM },
    ],
  },
  terms: {
    title: "Terms & conditions",
    description: "Terms for using the Imotionally storefront.",
    draftNotice: true,
    sections: [
      { heading: "Using this store", body: LOREM_IPSUM },
      { heading: "Orders and payment", body: LOREM_IPSUM },
      { heading: "Personalized products", body: LOREM_IPSUM },
    ],
  },
  unsubscribe: {
    title: "Email preferences",
    description: "Manage your Imotionally marketing email preferences.",
    robots: { index: false, follow: false },
    sections: [
      {
        heading: "Unsubscribe",
        body: "Email preference changes are not connected yet. Please use the unsubscribe link in your email once email preferences are enabled.",
      },
    ],
    actionPending: true,
  },
};

export function getContentSlugs() {
  return Object.keys(CONTENT_PAGES);
}

export async function getContentPage(slug) {
  "use cache";
  cacheLife("days");
  cacheTag("content");
  return CONTENT_PAGES[slug] ?? null;
}
