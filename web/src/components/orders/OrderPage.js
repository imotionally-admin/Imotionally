"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import Button from "@/components/ui/Button";
import { getFirebaseClient } from "@/lib/firebase/client";
import { formatPrice } from "@/utils/formatPrice";
import styles from "./OrderPage.module.css";

let razorpayScriptPromise;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error("Secure payment could not be loaded. Please try again."));
      };
      document.head.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

function getOrderDate(createdAt) {
  if (typeof createdAt?.toDate !== "function") return "Date unavailable";
  return createdAt.toDate().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getStatusLabel(status) {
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

export default function OrderPage({ orderId }) {
  const auth = useAuth();
  const authModal = useAuthModal();
  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [retryError, setRetryError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const retryLockRef = useRef(false);

  useEffect(() => {
    if (auth.loading) return undefined;
    if (!auth.user || !auth.configured) return undefined;

    const client = getFirebaseClient();
    if (!client.configured || !client.db) return undefined;

    const unsubscribe = onSnapshot(
      doc(client.db, "orders", orderId),
      (snapshot) => {
        if (!snapshot.exists() || snapshot.data().userId !== auth.user.uid) {
          setOrder(null);
          setLoadError("This order could not be found for your account.");
        } else {
          setOrder({ id: snapshot.id, ...snapshot.data() });
          setLoadError("");
        }
        setIsLoading(false);
      },
      () => {
        setLoadError("Order details could not be loaded. Please sign in again or try later.");
        setIsLoading(false);
      },
    );
    return unsubscribe;
  }, [auth.loading, auth.user, auth.configured, orderId]);

  async function retryPayment() {
    if (retryLockRef.current || !auth.user) return;
    retryLockRef.current = true;
    setIsRetrying(true);
    setRetryError("");
    try {
      const token = await auth.getIdToken();
      const response = await fetch(`/api/orders/${orderId}/retry`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Payment retry could not be started.");
      await loadRazorpayScript();
      const payment = new window.Razorpay({
        key: result.keyId,
        amount: result.amountPaise,
        currency: result.currency,
        name: "Imotionally",
        description: "Personalized storybook order",
        order_id: result.razorpayOrderId,
        prefill: {
          name: result.contact.name,
          email: result.contact.email,
          contact: result.contact.phone,
        },
        handler: async (paymentResponse) => {
          try {
            const currentToken = await auth.getIdToken();
            const verification = await fetch("/api/payments/verify", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${currentToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ orderId, ...paymentResponse }),
            });
            const verified = await verification.json();
            if (!verification.ok) {
              throw new Error(verified.error || "Payment verification failed.");
            }
            setIsRetrying(false);
          } catch (error) {
            setRetryError(
              error instanceof Error
                ? error.message
                : "Payment could not be verified. Your order remains unchanged.",
            );
            setIsRetrying(false);
          }
        },
        modal: {
          ondismiss: () => setIsRetrying(false),
        },
      });
      payment.on("payment.failed", () => {
        setRetryError("Payment didn’t go through. You can try again.");
        setIsRetrying(false);
      });
      payment.open();
    } catch (error) {
      setRetryError(error instanceof Error ? error.message : "Payment retry could not be started.");
      setIsRetrying(false);
    } finally {
      retryLockRef.current = false;
    }
  }

  async function downloadEbook(item) {
    const personalization = item.line.personalization;
    const character = personalization.characters[0];
    if (!character) {
      setRetryError("The personalized digital copy is not available for this order.");
      return;
    }

    setIsDownloading(true);
    setRetryError("");
    try {
      const { downloadPersonalizedPdf } = await import("@/lib/personalization/createPdf");
      await downloadPersonalizedPdf({
        book: { slug: item.line.slug, build: {
          version: item.line.bookVersion,
          contentHash: item.line.contentHash,
        } },
        selection: {
          appearanceChoices: character.appearanceChoices ?? {
            skinTone: character.skinTone,
            hairColour: character.hairColour,
            hairStyle: character.hairStyle,
          },
        },
        name: character.name,
        characters: personalization.characters.map((savedCharacter) => ({
          id: savedCharacter.id,
          name: savedCharacter.name,
          appearanceChoices: savedCharacter.appearanceChoices ?? {
            skinTone: savedCharacter.skinTone ?? "",
            hairColour: savedCharacter.hairColour ?? "",
            hairStyle: savedCharacter.hairStyle ?? "",
          },
        })),
        coverCharacterId:
          personalization.coverCharacterId ?? character.id,
        coverColorId: item.line.coverColor,
        dedication: personalization.dedication,
        sender: personalization.sender ?? "",
      });
    } catch (error) {
      setRetryError(error instanceof Error ? error.message : "The digital copy could not be created.");
    } finally {
      setIsDownloading(false);
    }
  }

  if (auth.loading) {
    return <div className={styles.state} role="status">Loading your order…</div>;
  }

  if (!auth.configured) {
    return (
      <div className={styles.state} role="alert">
        <h1>Order services are not configured</h1>
        <p>{auth.configurationMessage}</p>
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className={styles.state} role="alert">
        <h1>We can’t load this order</h1>
        <p>Your sign-in session has expired. Sign in to view this order.</p>
        <Button onClick={() => authModal.openAuthModal("login", `/order/${orderId}`)}>
          Sign in
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return <div className={styles.state} role="status">Loading your order…</div>;
  }

  if (loadError) {
    return (
      <div className={styles.state} role="alert">
        <h1>We can’t load this order</h1>
        <p>{loadError}</p>
        <Button onClick={() => authModal.openAuthModal("login", `/order/${orderId}`)}>
          Sign in
        </Button>
      </div>
    );
  }

  const paid = order?.status === "paid";
  const awaitingPayment = ["payment_pending", "payment_failed"].includes(order?.status);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Order update</p>
          <h1>{paid ? "Your story is on its way" : getStatusLabel(order.status)}</h1>
          <p>Order <strong>{order.orderId}</strong> · {getOrderDate(order.createdAt)}</p>
        </div>
        <span className={`${styles.statusBadge} ${paid ? styles.paid : ""}`}>{getStatusLabel(order.status)}</span>
      </header>

      {paid && (
        <div className={styles.successBanner} role="status">
          <strong>Thank you for bringing a story to life.</strong>
          <p>We’ve received your payment. We’ll share updates as your order moves forward.</p>
        </div>
      )}
      {awaitingPayment && (
        <div className={styles.retryBanner}>
          <div>
            <h2>{order.status === "payment_failed" ? "Payment wasn’t completed" : "Complete your payment"}</h2>
            <p>Your order details are saved. Retry securely with the same order.</p>
          </div>
          <Button onClick={retryPayment} loading={isRetrying}>Retry payment</Button>
        </div>
      )}
      {retryError && <p className={styles.error} role="alert">{retryError}</p>}

      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="order-items-title">
          <h2 id="order-items-title">Your storybooks</h2>
          <div className={styles.items}>
            {order.items.map((item) => {
              const characters = item.line.personalization?.characters ?? [];
              return (
                <article className={styles.item} key={item.line.lineId}>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.formatLabel} · {item.line.quantity} {item.line.quantity === 1 ? "copy" : "copies"}</p>
                    {characters.map((character) => (
                      <p key={character.id}>Personalized for {character.name}</p>
                    ))}
                  </div>
                  <strong>{formatPrice(item.totalPaise)}</strong>
                  {paid && item.line.format === "ebook" && (
                    <Button variant="secondary" loading={isDownloading} onClick={() => downloadEbook(item)}>Download digital book</Button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <aside className={styles.card} aria-labelledby="order-summary-title">
          <h2 id="order-summary-title">Order summary</h2>
          <dl className={styles.totals}>
            <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotalPaise)}</dd></div>
            {order.discountPaise > 0 && <div><dt>Bundle savings</dt><dd>−{formatPrice(order.discountPaise)}</dd></div>}
            <div><dt>Shipping & tax</dt><dd>{formatPrice(order.totals.shippingPaise + order.totals.taxPaise)}</dd></div>
            <div className={styles.total}><dt>{paid ? "Total paid" : "Order total"}</dt><dd>{formatPrice(order.amountPaise)}</dd></div>
          </dl>
          <div className={styles.delivery}>
            <h3>Delivery details</h3>
            <p>{order.contact.name}<br />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}<br />{order.address.city}, {order.address.state} {order.address.postalCode}</p>
          </div>
          <div className={styles.inlineActions}>
            <Button variant="secondary" arrow={false} onClick={() => window.print()}>Print invoice</Button>
            <Link href="/books">Continue shopping</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
