import Link from "next/link";
import Button from "@/components/ui/Button";

export const metadata = {
  title: "Session expired",
  robots: { index: false, follow: false },
};

export default function SessionExpiredPage() {
  return (
    <section className="section">
      <div className="container stack">
        <p className="lead">Your session has expired.</p>
        <h1>Please sign in to <strong className="hl">continue.</strong></h1>
        <p>Sign in again to continue shopping.</p>
        <div className="cluster">
          <Button href="/login?redirect=%2Faccount">Sign in</Button>
          <Link href="/books">Continue shopping</Link>
        </div>
      </div>
    </section>
  );
}
