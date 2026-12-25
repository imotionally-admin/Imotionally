"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { useCart } from "@/context/CartContext";
import { INDIA_STATES } from "@/lib/data/indiaStates";
import { calculateCartPricing } from "@/lib/cart/pricing";
import { formatPrice } from "@/utils/formatPrice";
import styles from "./CheckoutPage.module.css";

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

const INITIAL_ADDRESS = {
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const auth = useAuth();
  const authModal = useAuthModal();
  const cart = useCart();
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [address, setAddress] = useState(INITIAL_ADDRESS);
  const [checkoutConfig, setCheckoutConfig] = useState(null);
  const [configError, setConfigError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef(null);

  const pricing = useMemo(
    () =>
      calculateCartPricing(cart.lines, (line) => {
        const format = cart.catalogInfo[line.slug]?.formats?.find(
          (item) => item.id === line.format,
        );
        return cart.priceSnapshots[line.lineId] ?? format?.price ?? 0;
      }),
    [cart.lines, cart.priceSnapshots, cart.catalogInfo],
  );

  useEffect(() => {
    const controller = new AbortController();
    async function readConfiguration() {
      try {
        const response = await fetch("/api/checkout/config", {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await response.json();
        setCheckoutConfig(result);
        if (!result.configured) {
          setConfigError(
            result.missing?.length
              ? `Checkout setup is incomplete. Configure: ${result.missing.join(", ")}.`
              : result.error || "Checkout setup is incomplete.",
          );
        }
      } catch (error) {
        if (error.name === "AbortError") return;
        setConfigError("Checkout settings could not be loaded. Please try again.");
      }
    }

    readConfiguration();
    return () => controller.abort();
  }, []);

  function updateContact(event) {
    const { name, value } = event.target;
    setContact((current) => ({ ...current, [name]: value }));
    setPaymentOrder(null);
  }

  function updateAddress(event) {
    const { name, value } = event.target;
    setAddress((current) => ({ ...current, [name]: value }));
    setPaymentOrder(null);
  }

  async function launchPayment(order, token) {
    await loadRazorpayScript();
    const razorpay = new window.Razorpay({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      name: "Imotionally",
      description: "Personalized storybook order",
      order_id: order.razorpayOrderId,
      prefill: {
        name: order.contact.name,
        email: order.contact.email,
        contact: order.contact.phone,
      },
      handler: async (paymentResponse) => {
        setRequestError("");
        try {
          const currentToken = await auth.getIdToken();
          const response = await fetch("/api/payments/verify", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${currentToken ?? token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              orderId: order.orderId,
              ...paymentResponse,
            }),
          });
          const result = await response.json();
          if (!response.ok) {
            throw new Error(result.error || "Payment verification failed.");
          }
          cart.lines.forEach((line) => cart.removeLine(line.lineId));
          router.replace(`/order/${order.orderId}`);
        } catch (error) {
          setRequestError(
            error instanceof Error
              ? error.message
              : "Payment could not be verified. Your cart is unchanged.",
          );
        }
      },
      modal: {
        ondismiss: () => setIsSubmitting(false),
      },
      theme: {},
    });
    razorpay.on("payment.failed", () => {
      setRequestError(
        "Your payment didn’t go through. You can retry this order without losing your cart.",
      );
      setIsSubmitting(false);
    });
    razorpay.open();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitLockRef.current) return;
    if (!cart.lines.length) {
      setRequestError("Your cart is empty.");
      return;
    }
    if (
      !cart.hydrated ||
      cart.priceStatus !== "verified" ||
      cart.priceChanges.length > 0
    ) {
      setRequestError("Review and verify your cart prices before checkout.");
      return;
    }
    if (!checkoutConfig?.configured) {
      setRequestError(configError || "Checkout is not configured yet.");
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setRequestError("");
    try {
      let user = auth.user;
      if (!user) {
        const credential = await auth.signInAsGuest();
        user = credential.user;
      }
      const token = await user.getIdToken();
      const currentAttempt = {
        contact: {
          name: contact.name.trim(),
          email: contact.email.trim().toLowerCase(),
          phone: contact.phone.trim(),
        },
        address: {
          line1: address.line1.trim(),
          line2: address.line2.trim(),
          city: address.city.trim(),
          state: address.state,
          postalCode: address.postalCode.trim(),
        },
        shippingMethod: checkoutConfig.shippingMethod.id,
        lines: cart.lines,
      };
      const signature = JSON.stringify(currentAttempt);
      if (paymentOrder?.signature === signature) {
        await launchPayment(paymentOrder.order, token);
        return;
      }

      idempotencyKeyRef.current ??= window.crypto.randomUUID();
      const response = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...currentAttempt,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        idempotencyKeyRef.current = null;
        if (result.missing?.length) {
          setConfigError(
            `Checkout setup is incomplete. Configure: ${result.missing.join(", ")}.`,
          );
        }
        throw new Error(result.error || "A payment order could not be created.");
      }
      const savedOrder = { order: result, signature };
      setPaymentOrder(savedOrder);
      await launchPayment(result, token);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Checkout could not be started. Please try again.",
      );
      setIsSubmitting(false);
    } finally {
      submitLockRef.current = false;
    }
  }

  if (cart.hydrated && cart.lines.length === 0) {
    return (
      <section className={styles.emptyState}>
        <h1>Your cart is empty</h1>
        <p>Add a personalized book before checking out.</p>
        <Button href="/books" arrow={false}>
          Browse Books
        </Button>
      </section>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Secure checkout</p>
          <h1>Delivery details</h1>
        </div>
        <Link href="/cart">Back to cart</Link>
      </header>

      {configError ? (
        <div className={styles.configuration} role="status">
          <strong>Online checkout is not enabled yet.</strong>
          <p>{configError}</p>
          <p>
            Payments remain disabled until these server settings and Firebase
            services are configured. No payment is simulated.
          </p>
        </div>
      ) : null}
      {requestError || cart.priceStatus === "unavailable" ? (
        <p className={styles.error} role="alert">
          {requestError || "A book in your cart is no longer available."}
        </p>
      ) : null}
      {auth.user && !auth.user.isAnonymous ? (
        <p className={styles.signedIn}>Signed in as {auth.user.email}</p>
      ) : (
        <p className={styles.fasterCheckout}>
          Already have an account?{" "}
          <button type="button" onClick={() => authModal.openAuthModal("login", "/checkout")}>
            Sign in for faster checkout
          </button>
        </p>
      )}

      <form className={styles.layout} onSubmit={handleSubmit}>
        <div className={styles.formSections}>
          <section className={styles.formCard} aria-labelledby="checkout-contact-title">
            <h2 className={styles.formCardTitle} id="checkout-contact-title">
              Contact
            </h2>
            <div className={styles.fields}>
              <Input
                label="Full name"
                name="name"
                autoComplete="name"
                value={contact.name}
                onChange={updateContact}
                minLength={2}
                maxLength={80}
                required
                disabled={isSubmitting}
              />
              <Input
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                value={contact.email}
                onChange={updateContact}
                maxLength={254}
                required
                disabled={isSubmitting}
              />
              <Input
                label="Phone number"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+91 98765 43210"
                pattern="(?:\+91[\s-]?)?[6-9][0-9]{9}"
                value={contact.phone}
                onChange={updateContact}
                required
                disabled={isSubmitting}
              />
            </div>
          </section>

          <section className={styles.formCard} aria-labelledby="checkout-address-title">
            <h2 className={styles.formCardTitle} id="checkout-address-title">
              Delivery address · India
            </h2>
            <div className={styles.fields}>
              <Input
                label="Address line 1"
                name="line1"
                autoComplete="address-line1"
                value={address.line1}
                onChange={updateAddress}
                minLength={3}
                maxLength={160}
                required
                disabled={isSubmitting}
              />
              <Input
                label="Address line 2 (optional)"
                name="line2"
                autoComplete="address-line2"
                value={address.line2}
                onChange={updateAddress}
                maxLength={160}
                disabled={isSubmitting}
              />
              <Input
                label="City"
                name="city"
                autoComplete="address-level2"
                value={address.city}
                onChange={updateAddress}
                minLength={2}
                maxLength={80}
                required
                disabled={isSubmitting}
              />
              <Select
                label="State or union territory"
                name="state"
                value={address.state}
                onChange={updateAddress}
                placeholder="Choose a state"
                options={INDIA_STATES.map((state) => ({
                  value: state,
                  label: state,
                }))}
                required
                disabled={isSubmitting}
              />
              <Input
                label="PIN code"
                name="postalCode"
                autoComplete="postal-code"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                minLength={6}
                maxLength={6}
                value={address.postalCode}
                onChange={updateAddress}
                required
                disabled={isSubmitting}
              />
            </div>
          </section>
          <p className={styles.privacy}>
            Your delivery details are used only to process and deliver this order.
          </p>
        </div>

        <aside className={styles.summary} aria-labelledby="checkout-summary-title">
          <button
            type="button"
            className={styles.summaryToggle}
            aria-expanded={summaryOpen}
            onClick={() => setSummaryOpen((open) => !open)}
          >
            <span>Order summary · {cart.itemCount} copies</span>
            <strong>{formatPrice(pricing.totalPaise)}</strong>
          </button>
          <div
            className={`${styles.summaryBody} ${
              summaryOpen ? styles.summaryBodyOpen : ""
            }`}
          >
            <h2 id="checkout-summary-title">Your order</h2>
            <ul className={styles.summaryItems}>
              {pricing.lineItems.map((item) => {
                const line = cart.lines.find(
                  (entry) => entry.lineId === item.lineId,
                );
                const book = cart.catalogInfo[line?.slug];
                return (
                  <li key={item.lineId}>
                    <span>
                      {book?.title ?? line?.slug} × {item.quantity}
                    </span>
                    <strong>{formatPrice(item.totalPaise)}</strong>
                  </li>
                );
              })}
            </ul>
            <div className={styles.summaryRow}>
              <span>Books subtotal</span>
              <span>{formatPrice(pricing.subtotalPaise)}</span>
            </div>
            {pricing.discountPaise > 0 ? (
              <div className={styles.savingsRow}>
                <span>Bundle savings</span>
                <span>−{formatPrice(pricing.discountPaise)}</span>
              </div>
            ) : null}
            <div className={styles.summaryRow}>
              <span>
                {checkoutConfig?.shippingMethod?.label || "Shipping"}
              </span>
              <span>Calculated securely</span>
            </div>
            <div className={styles.summaryRow}>
              <span>GST</span>
              <span>Calculated securely</span>
            </div>
            <div className={styles.grandTotal}>
              <span>Book total before shipping and tax</span>
              <strong>{formatPrice(pricing.totalPaise)}</strong>
            </div>
            <Button
              type="submit"
              arrow={false}
              fullWidth
              loading={isSubmitting}
              disabled={
                !auth.configured ||
                !checkoutConfig?.configured ||
                !cart.hydrated ||
                cart.priceStatus !== "verified" ||
                cart.priceChanges.length > 0
              }
            >
              {isSubmitting ? "Opening secure payment…" : "Pay securely"}
            </Button>
            <p className={styles.paymentNote}>
              The final total, including configured shipping and GST, is
              recalculated on the server before payment.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
