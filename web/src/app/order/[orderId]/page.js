import { Suspense } from "react";
import OrderPage from "@/components/orders/OrderPage";

export const metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export default async function OrderRoute({ params }) {
  const { orderId } = await params;
  return (
    <Suspense fallback={<div className="section">Loading your order…</div>}>
      <section className="section">
        <div className="container">
          <OrderPage orderId={orderId} />
        </div>
      </section>
    </Suspense>
  );
}
