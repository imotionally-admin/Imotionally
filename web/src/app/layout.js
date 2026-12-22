import { DM_Sans, Playfair_Display } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RouteShell from "@/components/layout/RouteShell";
import CookieConsent from "@/components/layout/CookieConsent";
import MaintenancePage from "@/components/layout/MaintenancePage";
import { ToastProvider } from "@/context/ToastContext";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModalProvider } from "@/context/AuthModalContext";
import { SITE_CONFIG } from "@/lib/data/site";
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

function getOrganizationJsonLd() {
  const siteUrl = metadata.metadataBase.toString();
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Imotionally",
    url: siteUrl,
    logo: new URL("/logo.png", siteUrl).toString(),
  }).replace(/</g, "\\u003c");
}

export default function RootLayout({ children }) {
  const organizationJsonLd = getOrganizationJsonLd();

  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`}>
      <body>
        <script type="application/ld+json">{organizationJsonLd}</script>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {SITE_CONFIG.maintenanceMode ? (
          <MaintenancePage />
        ) : (
          <ToastProvider>
            <AuthProvider>
              <AuthModalProvider>
                <CartProvider>
                  <RouteShell header={<Header />} footer={<Footer />}>
                    {children}
                  </RouteShell>
                </CartProvider>
              </AuthModalProvider>
            </AuthProvider>
            <CookieConsent />
          </ToastProvider>
        )}
      </body>
    </html>
  );
}
