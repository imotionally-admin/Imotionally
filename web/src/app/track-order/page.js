import { Suspense } from "react";
import TrackOrderPage from "@/components/orders/TrackOrderPage";

export const metadata = {
  title: "Track your order",
  robots: { index: false, follow: false },
};

export default function TrackOrderRoute() {
  return (
    <Suspense fallback={<div className="section">Loading order lookup…</div>}>
      <section className="section">
        <div className="container">
          <TrackOrderPage />
        </div>
      </section>
    </Suspense>
  );
}
