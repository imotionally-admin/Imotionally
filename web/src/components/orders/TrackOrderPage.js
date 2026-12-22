"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { formatPrice } from "@/utils/formatPrice";
import styles from "./TrackOrderPage.module.css";

function statusLabel(status) {
  const labels = {
    payment_pending: "Payment pending",
    payment_failed: "Payment failed",
    paid: "Payment received",
    processing: "Being prepared",
    shipped: "On the way",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };
  return labels[status] ?? "Order status updated";
}

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setIsLoading(true);
    setError("");
    setOrder(null);
    try {
      const response = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderId.trim(), email: email.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Order details could not be found.");
      setOrder(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Order details could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>Order tracking</p>
        <h1>Where is your <strong className="hl">story?</strong></h1>
        <p>Enter the order number and email used at checkout to see the latest update.</p>
      </div>

      <form className={styles.form} onSubmit={submit}>
        <Input
          label="Order number"
          value={orderId}
          onChange={(event) => setOrderId(event.target.value)}
          autoComplete="off"
          required
          maxLength={36}
          pattern="[0-9a-fA-F-]{36}"
          hint="Find this in your order confirmation."
        />
        <Input
          label="Checkout email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={254}
        />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <Button type="submit" loading={isLoading}>Find my order</Button>
      </form>

      {order && (
        <section className={styles.result} aria-live="polite">
          <div className={styles.resultHeading}>
            <div>
              <p className={styles.eyebrow}>Order {order.orderId}</p>
              <h2>{statusLabel(order.status)}</h2>
            </div>
            {order.createdAt && <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString("en-IN")}</time>}
          </div>
          <ul className={styles.items}>
            {order.items.map((item, index) => (
              <li key={`${item.title}-${index}`}>
                <span>{item.title} · {item.formatLabel} × {item.quantity}</span>
                <strong>{formatPrice(item.totalPaise)}</strong>
              </li>
            ))}
          </ul>
          <div className={styles.total}>
            <span>Order total</span>
            <strong>{formatPrice(order.amountPaise)}</strong>
          </div>
        </section>
      )}
    </div>
  );
}
