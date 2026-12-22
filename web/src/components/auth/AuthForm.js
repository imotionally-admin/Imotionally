"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { isValidEmail } from "@/lib/validation/email";
import { getSafeRedirect } from "@/lib/auth/redirect";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import styles from "./AuthForm.module.css";

export default function AuthForm({
  mode = "login",
  redirectTo,
  onSwitchMode,
  onClose,
  onSuccess,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const authModal = useAuthModal();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const redirect = getSafeRedirect(redirectTo ?? searchParams.get("redirect"));

  async function completeSignIn() {
    if (onSuccess) {
      onSuccess();
      return;
    }
    router.replace(redirect);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setStatus("");

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "register" && name.trim().length < 2) {
      setError("Enter your name.");
      return;
    }
    if (mode === "reset" && password !== confirmPassword) {
      setError("Your passwords don’t match.");
      return;
    }
    if ((mode === "register" || mode === "reset") && password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        await auth.signIn(email, password);
        await completeSignIn();
      } else if (mode === "register") {
        await auth.register(name, email, password);
        setStatus("Your account is ready. Check your email to verify it.");
        await completeSignIn();
      } else if (mode === "forgot") {
        await auth.requestPasswordReset(email);
        setStatus("If an account exists for that address, a reset email is on its way.");
      } else if (mode === "reset") {
        const actionCode = searchParams.get("oobCode");
        if (!actionCode) {
          throw new Error("This password reset link is incomplete or invalid.");
        }
        await auth.resetPassword(actionCode, password);
        setStatus("Your password has been updated. You can sign in now.");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We couldn’t complete that request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setError("");
    try {
      await auth.signInWithGoogle();
      await completeSignIn();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Google sign-in could not be completed.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    setLoading(true);
    setError("");
    setStatus("");
    try {
      await auth.resendVerificationEmail();
      setStatus("A new verification email has been sent.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The verification email could not be sent.",
      );
    } finally {
      setLoading(false);
    }
  }

  const heading =
    mode === "register"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "reset"
          ? "Choose a new password"
          : "Welcome back";

  return (
    <section className={styles.card} aria-labelledby="auth-title">
      {onClose ? (
        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      ) : null}
      <header className={styles.header}>
        <p className={styles.eyebrow}>Imotionally</p>
        <h1 id="auth-title">{heading}</h1>
        <p>
          {mode === "register"
            ? "Save your stories and keep your orders together."
            : mode === "forgot"
              ? "We’ll email you a secure password reset link."
              : mode === "reset"
                ? "Use a strong password you haven’t used before."
                : "Sign in to pick up where your story left off."}
        </p>
      </header>

      {!auth.configured ? (
        <p className={styles.configurationMessage} role="status">
          {auth.configurationMessage}
        </p>
      ) : null}
      {auth.user && !auth.user.isAnonymous && !auth.user.emailVerified ? (
        <div className={styles.verificationMessage} role="status">
          <p>Your email address still needs verification.</p>
          <button
            type="button"
            disabled={loading}
            onClick={handleResendVerification}
          >
            Resend verification email
          </button>
        </div>
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className={styles.success} role="status">
          {status}
        </p>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit}>
        {mode === "register" ? (
          <label>
            Name
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={80}
              required
              disabled={!auth.configured || loading}
            />
          </label>
        ) : null}
        {mode !== "reset" ? (
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
              disabled={!auth.configured || loading}
            />
          </label>
        ) : null}
        {mode === "login" || mode === "register" || mode === "reset" ? (
          <label>
            {mode === "reset" ? "New password" : "Password"}
            <input
              type="password"
              autoComplete={
                mode === "register"
                  ? "new-password"
                  : mode === "reset"
                    ? "new-password"
                    : "current-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={mode === "login" ? 1 : 8}
              maxLength={128}
              required
              disabled={!auth.configured || loading}
            />
          </label>
        ) : null}
        {mode === "reset" ? (
          <label>
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              required
              disabled={!auth.configured || loading}
            />
          </label>
        ) : null}
        <Button
          type="submit"
          arrow={false}
          fullWidth
          loading={loading}
          disabled={!auth.configured}
        >
          {mode === "register"
            ? "Create account"
            : mode === "forgot"
              ? "Send reset link"
              : mode === "reset"
                ? "Update password"
                : "Sign in"}
        </Button>
      </form>

      {mode === "login" || mode === "register" ? (
        <>
          <div className={styles.divider}>
            <span>or</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            arrow={false}
            fullWidth
            loading={loading}
            disabled={!auth.configured}
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>
        </>
      ) : null}

      <nav className={styles.links} aria-label="Account options">
        {mode === "login" ? (
          <>
            {onSwitchMode ? (
              <button type="button" onClick={() => onSwitchMode("forgot")}>
                Forgot password?
              </button>
            ) : (
              <Link href={`/forgot-password${searchParams.get("redirect") ? `?redirect=${encodeURIComponent(searchParams.get("redirect"))}` : ""}`}>
                Forgot password?
              </Link>
            )}
            <span>
              New here?{" "}
              {onSwitchMode ? (
                <button type="button" onClick={() => onSwitchMode("register")}>
                  Create an account
                </button>
              ) : (
                <Link
                  href={`/register${searchParams.get("redirect") ? `?redirect=${encodeURIComponent(searchParams.get("redirect"))}` : ""}`}
                >
                  Create an account
                </Link>
              )}
            </span>
          </>
        ) : mode === "register" ? (
          <span>
            Already have an account?{" "}
            {onSwitchMode ? (
              <button type="button" onClick={() => onSwitchMode("login")}>
                Sign in
              </button>
            ) : (
              <Link href="/login">Sign in</Link>
            )}
          </span>
        ) : mode === "forgot" || mode === "reset" ? (
          <button
            type="button"
            onClick={() =>
              onSwitchMode
                ? onSwitchMode("login")
                : authModal.openAuthModal("login", redirect)
            }
          >
            Back to sign in
          </button>
        ) : (
          <button type="button" onClick={() => authModal.openAuthModal("login", redirect)}>
            Back to sign in
          </button>
        )}
      </nav>
    </section>
  );
}
