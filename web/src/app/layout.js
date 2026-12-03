import { DM_Sans, Playfair_Display } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RouteShell from "@/components/layout/RouteShell";
import { ToastProvider } from "@/context/ToastContext";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Imotionally | Personalized Storybooks",
    template: "%s | Imotionally",
  },
  description:
    "Beautifully crafted, deeply personalized storybooks for every age. Celebrate birthdays, milestones and the relationships that matter.",
  openGraph: {
    type: "website",
    siteName: "Imotionally",
    locale: "en_IN",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4eff5",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ToastProvider>
          <RouteShell header={<Header />} footer={<Footer />}>
            {children}
          </RouteShell>
        </ToastProvider>
      </body>
    </html>
  );
}
