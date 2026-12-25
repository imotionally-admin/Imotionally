"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { getAccountData, saveAccountProfile, saveAccountAddress, deleteAccountAddress } from "@/lib/account/data";
import { INDIA_STATES } from "@/lib/data/indiaStates";
import { formatPrice } from "@/utils/formatPrice";
import styles from "./AccountPage.module.css";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "addresses", label: "Addresses" },
  { id: "orders", label: "Orders" },
  { id: "stories", label: "Saved stories" },
  { id: "security", label: "Security" },
];

const EMPTY_ADDRESS = {
  label: "",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
};

function getTimestamp(value) {
  if (typeof value?.toDate === "function") return value.toDate();
  if (typeof value === "string") return new Date(value);
  return null;
}

function AccountPageContent({ auth, toast, initialTab, books }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState({ displayName: "", marketingOptIn: false });
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [editingAddressId, setEditingAddressId] = useState("");
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(auth.user.emailVerified);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const accountData = await getAccountData(auth.user.uid);
      setData(accountData);
      setProfile({
        displayName: accountData.profile.displayName ?? auth.user.displayName ?? "",
        marketingOptIn: Boolean(accountData.profile.marketingOptIn),
      });
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Account data could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, [auth.user]);

  useEffect(() => {
    let active = true;
    getAccountData(auth.user.uid)
      .then((accountData) => {
        if (!active) return;
        setData(accountData);
        setProfile({
          displayName: accountData.profile.displayName ?? auth.user.displayName ?? "",
          marketingOptIn: Boolean(accountData.profile.marketingOptIn),
        });
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Account data could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [auth.user, auth.userRevision]);

  const providerIds = useMemo(
    () => auth.user.providerData.map((item) => item.providerId),
    [auth.user.providerData],
  );
  const isPasswordAccount = providerIds.includes("password");
  const booksBySlug = useMemo(
    () => Object.fromEntries(books.map((book) => [book.slug, book])),
    [books],
  );

  async function saveProfile(event) {
    event.preventDefault();
    if (profile.displayName.trim().length < 2) {
      toast.error("Enter a name with at least two characters.");
      return;
    }
    setIsSaving(true);
    try {
      await saveAccountProfile(auth.user.uid, profile);
      await auth.updateDisplayName(profile.displayName);
      toast.success("Your profile has been updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your profile could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAddress(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      await saveAccountAddress(auth.user.uid, address, editingAddressId || undefined);
      setAddress(EMPTY_ADDRESS);
      setEditingAddressId("");
      await refresh();
      toast.success(editingAddressId ? "Address updated." : "Address saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Address could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  function editAddress(item) {
    setEditingAddressId(item.id);
    setAddress({
      label: item.label ?? "",
      fullName: item.fullName ?? "",
      phone: item.phone ?? "",
      line1: item.line1 ?? "",
      line2: item.line2 ?? "",
      city: item.city ?? "",
      state: item.state ?? "",
      postalCode: item.postalCode ?? "",
    });
  }

  async function confirmDeleteAddress() {
    if (!addressToDelete) return;
    setIsSaving(true);
    try {
      await deleteAccountAddress(auth.user.uid, addressToDelete.id);
      setAddressToDelete(null);
      await refresh();
      toast.success("Address removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Address could not be removed.");
    } finally {
      setIsSaving(false);
    }
  }

  async function updatePassword(event) {
    event.preventDefault();
    if (nextPassword.length < 8) {
      toast.error("Choose a password with at least eight characters.");
      return;
    }
    if (nextPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setIsSaving(true);
    try {
      await auth.changePassword(currentPassword, nextPassword);
      setCurrentPassword("");
      setNextPassword("");
      setConfirmPassword("");
      toast.success("Your password has been changed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Password could not be changed.");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDeleteAccount(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      await auth.deleteAccount(deletePassword);
      toast.success("Your account and personal data have been deleted.");
      setShowDeleteAccount(false);
      setDeletePassword("");
      router.replace("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Account deletion could not be completed.");
    } finally {
      setIsSaving(false);
    }
  }

  async function signOut() {
    setIsSaving(true);
    try {
      await auth.signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "You could not be signed out.");
    } finally {
      setIsSaving(false);
    }
  }

  function closeDeleteAccount() {
    setShowDeleteAccount(false);
    setDeletePassword("");
  }

  async function resendVerification() {
    setIsSaving(true);
    try {
      await auth.resendVerificationEmail();
      toast.success("A verification email has been sent.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The verification email could not be sent.");
    } finally {
      setIsSaving(false);
    }
  }

  async function refreshVerification() {
    setIsSaving(true);
    try {
      await auth.reloadUser();
      setIsEmailVerified(auth.user.emailVerified);
      toast.info(auth.user.emailVerified ? "Your email is verified." : "Email verification is still pending.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification status could not be checked.");
    } finally {
      setIsSaving(false);
    }
  }

  function resumeStory(story) {
    const book = booksBySlug[story.slug];
    if (!book) {
      toast.error("This book is no longer available to personalize.");
      return;
    }
    try {
      window.localStorage.setItem(
        `imotionally:personalization-draft:${story.slug}`,
        JSON.stringify(story.draft),
      );
      router.push(`/books/${story.slug}/personalize`);
    } catch {
      toast.error("Your saved story could not be opened in this browser.");
    }
  }

  if (isLoading) {
    return <div className={styles.status} role="status">Loading your account details…</div>;
  }
  if (loadError) {
    return (
      <div className={styles.errorState} role="alert">
        <p>{loadError}</p>
        <Button onClick={refresh} loading={isSaving}>Try again</Button>
      </div>
    );
  }

  return (
    <div className={styles.account}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Your Imotionally space</p>
          <h1>Welcome, <strong className="hl">{profile.displayName || "story lover"}</strong></h1>
          <p>Keep your details, deliveries and story ideas together.</p>
        </div>
        <Button variant="secondary" arrow={false} loading={isSaving} onClick={signOut}>Sign out</Button>
      </header>

      {!isEmailVerified && auth.user.email && (
        <aside className={styles.verifyBanner}>
          <p>Please verify <strong>{auth.user.email}</strong> to keep your account secure.</p>
          <div className={styles.inlineActions}>
            <Button variant="secondary" loading={isSaving} onClick={resendVerification}>Resend email</Button>
            <button type="button" className={styles.textButton} onClick={refreshVerification}>I’ve verified</button>
          </div>
        </aside>
      )}

      <div className={styles.layout}>
        <nav className={styles.tabs} aria-label="Account sections">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? styles.activeTab : ""}
              aria-current={activeTab === tab.id ? "page" : undefined}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.id === "orders" && data.orders.length > 0 && (
                <span className={styles.count}>{data.orders.length}</span>
              )}
            </button>
          ))}
        </nav>

        <section className={styles.panel} aria-labelledby="account-panel-title">
          <div className={styles.panelHeading}>
            <h2 id="account-panel-title">{TABS.find((tab) => tab.id === activeTab)?.label}</h2>
          </div>

          {activeTab === "profile" && (
            <form className={styles.form} onSubmit={saveProfile}>
              <Input
                label="Display name"
                name="displayName"
                autoComplete="name"
                maxLength={80}
                required
                value={profile.displayName}
                onChange={(event) => setProfile((current) => ({ ...current, displayName: event.target.value }))}
              />
              <Input label="Email address" type="email" value={auth.user.email ?? ""} readOnly />
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={profile.marketingOptIn}
                  onChange={(event) => setProfile((current) => ({ ...current, marketingOptIn: event.target.checked }))}
                />
                <span>Send me occasional stories, offers and updates.</span>
              </label>
              <Button type="submit" loading={isSaving}>Save profile</Button>
            </form>
          )}

          {activeTab === "addresses" && (
            <div className={styles.stack}>
              {data.addresses.length === 0 && <p className={styles.empty}>You haven’t saved a delivery address yet.</p>}
              <div className={styles.addressList}>
                {data.addresses.map((item) => (
                  <article className={styles.addressCard} key={item.id}>
                    <div>
                      <h3>{item.label}</h3>
                      <p>{item.fullName}<br />{item.line1}{item.line2 ? `, ${item.line2}` : ""}<br />{item.city}, {item.state} {item.postalCode}<br />{item.phone}</p>
                    </div>
                    <div className={styles.inlineActions}>
                      <button type="button" className={styles.textButton} onClick={() => editAddress(item)}>Edit</button>
                      <button type="button" className={`${styles.textButton} ${styles.dangerText}`} onClick={() => setAddressToDelete(item)}>Remove</button>
                    </div>
                  </article>
                ))}
              </div>
              <form className={styles.form} onSubmit={saveAddress}>
                <h3>{editingAddressId ? "Edit address" : "Add a delivery address"}</h3>
                <div className={styles.fieldGrid}>
                  <Input label="Address label" placeholder="Home, grandparents…" maxLength={40} required value={address.label} onChange={(event) => setAddress({ ...address, label: event.target.value })} />
                  <Input label="Full name" autoComplete="name" maxLength={80} required value={address.fullName} onChange={(event) => setAddress({ ...address, fullName: event.target.value })} />
                  <Input label="Phone" type="tel" autoComplete="tel" pattern="(?:\+91[\s-]?)?[6-9][0-9]{9}" required value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} />
                  <Input label="Address line 1" autoComplete="address-line1" maxLength={160} required value={address.line1} onChange={(event) => setAddress({ ...address, line1: event.target.value })} />
                  <Input label="Address line 2 (optional)" autoComplete="address-line2" maxLength={160} value={address.line2} onChange={(event) => setAddress({ ...address, line2: event.target.value })} />
                  <Input label="City" autoComplete="address-level2" maxLength={80} required value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} />
                  <Select label="State / Union territory" placeholder="Choose a state" options={INDIA_STATES.map((state) => ({ value: state, label: state }))} required value={address.state} onChange={(event) => setAddress({ ...address, state: event.target.value })} />
                  <Input label="PIN code" autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value })} />
                </div>
                <div className={styles.inlineActions}>
                  <Button type="submit" loading={isSaving}>{editingAddressId ? "Update address" : "Save address"}</Button>
                  {editingAddressId && <Button variant="ghost" arrow={false} onClick={() => { setEditingAddressId(""); setAddress(EMPTY_ADDRESS); }}>Cancel</Button>}
                </div>
              </form>
            </div>
          )}

          {activeTab === "orders" && (
            data.orders.length === 0 ? (
              <div className={styles.emptyState}>
                <p>Your storybook collection starts with a first order.</p>
                <Button href="/books">Explore books</Button>
              </div>
            ) : (
              <div className={styles.orderList}>
                {data.orders.map((order) => {
                  const date = getTimestamp(order.createdAt);
                  return (
                    <article className={styles.orderCard} key={order.id}>
                      <div>
                        <p className={styles.eyebrow}>Order placed {date && !Number.isNaN(date.valueOf()) ? date.toLocaleDateString("en-IN") : "—"}</p>
                        <h3>Order {order.orderId}</h3>
                        <p>{order.status === "paid" ? "Payment received" : order.status}</p>
                      </div>
                      <div className={styles.orderAction}>
                        <strong>{formatPrice(order.amountPaise ?? 0)}</strong>
                        <Link className={styles.textButton} href={`/order/${order.orderId}`}>View order</Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          )}

          {activeTab === "stories" && (
            data.stories.length === 0 ? (
              <div className={styles.emptyState}>
                <p>Personalization drafts you save will be waiting here.</p>
                <Button href="/books">Find a story</Button>
              </div>
            ) : (
              <div className={styles.orderList}>
                {data.stories.map((story) => {
                  const book = booksBySlug[story.slug];
                  const firstCharacter = book?.characters?.[0];
                  const childName = firstCharacter && story.draft?.characterDetails?.[firstCharacter.id]?.name;
                  return (
                    <article className={styles.orderCard} key={story.id}>
                      <div>
                        <p className={styles.eyebrow}>Saved story</p>
                        <h3>{book?.title ?? story.slug}</h3>
                        <p>{childName ? `Featuring ${childName}` : "Continue your personalization"}</p>
                      </div>
                      <Button disabled={!book} onClick={() => resumeStory(story)}>Resume</Button>
                    </article>
                  );
                })}
              </div>
            )
          )}

          {activeTab === "security" && (
            <div className={styles.stack}>
              {isPasswordAccount ? (
                <form className={styles.form} onSubmit={updatePassword}>
                  <h3>Change password</h3>
                  <Input label="Current password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                  <Input label="New password" type="password" autoComplete="new-password" minLength={8} required value={nextPassword} onChange={(event) => setNextPassword(event.target.value)} />
                  <Input label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                  <Button type="submit" loading={isSaving}>Change password</Button>
                </form>
              ) : (
                <div className={styles.infoCard}>
                  <h3>Password managed by your provider</h3>
                  <p>This account uses {providerIds.includes("google.com") ? "Google" : "your sign-in provider"} for secure sign-in.</p>
                </div>
              )}
              <div className={styles.deleteCard}>
                <div>
                  <h3>Delete account</h3>
                  <p>Your saved profile and addresses will be removed. Paid order records are retained only in anonymized form where required.</p>
                </div>
                <Button variant="secondary" arrow={false} onClick={() => setShowDeleteAccount(true)}>Delete account</Button>
              </div>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(addressToDelete)}
        onClose={() => setAddressToDelete(null)}
        title="Remove this address?"
        footer={
          <div className={styles.inlineActions}>
            <Button variant="ghost" arrow={false} onClick={() => setAddressToDelete(null)}>Keep address</Button>
            <Button variant="secondary" loading={isSaving} onClick={confirmDeleteAddress}>Remove address</Button>
          </div>
        }
      >
        <p>This delivery address will be deleted from your account.</p>
      </Modal>

      <Modal
        open={showDeleteAccount}
        onClose={closeDeleteAccount}
        title="Delete your account?"
        footer={
          <div className={styles.inlineActions}>
            <Button variant="ghost" arrow={false} onClick={closeDeleteAccount}>Cancel</Button>
            <Button variant="secondary" loading={isSaving} type="submit" form="delete-account-form">Permanently delete</Button>
          </div>
        }
      >
        <form id="delete-account-form" onSubmit={confirmDeleteAccount} className={styles.form}>
          <p>This action can’t be undone. Your saved profile, addresses, cart and personalization drafts will be deleted.</p>
          {isPasswordAccount && (
            <Input label="Current password" type="password" autoComplete="current-password" required value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
          )}
        </form>
      </Modal>
    </div>
  );
}

export default function AccountPage({ initialTab = "profile", books }) {
  const auth = useAuth();
  const toast = useToast();
  return (
    <AccountPageContent
      auth={auth}
      toast={toast}
      initialTab={initialTab}
      books={books}
    />
  );
}
