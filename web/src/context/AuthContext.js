"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";
import {
  getFirebaseClient,
  getFirebaseClientConfig,
} from "@/lib/firebase/client";
import { getAuthErrorMessage } from "@/lib/auth/errors";

const AuthContext = createContext(null);
const FIREBASE_CONFIG_MESSAGE =
  "Account services aren’t configured yet. Add the Firebase client settings to enable sign-in.";

function getClientAuth() {
  const client = getFirebaseClient();
  if (!client.configured || !client.auth) {
    throw new Error(FIREBASE_CONFIG_MESSAGE);
  }
  return client.auth;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRevision, setUserRevision] = useState(0);
  const [configured] = useState(() => getFirebaseClientConfig().configured);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) return undefined;
    const client = getFirebaseClient();
    if (!client.configured || !client.auth) {
      return undefined;
    }

    return onAuthStateChanged(
      client.auth,
      (nextUser) => {
        setUser(nextUser);
        setUserRevision((revision) => revision + 1);
        setLoading(false);
      },
      () => {
        setUser(null);
        setUserRevision((revision) => revision + 1);
        setLoading(false);
      },
    );
  }, [configured]);

  const signIn = useCallback(async (email, password) => {
    try {
      return await signInWithEmailAndPassword(
        getClientAuth(),
        email.trim(),
        password,
      );
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const register = useCallback(async (displayName, email, password) => {
    try {
      const credential = await createUserWithEmailAndPassword(
        getClientAuth(),
        email.trim(),
        password,
      );
      await updateProfile(credential.user, { displayName: displayName.trim() });
      try {
        await sendEmailVerification(credential.user);
      } catch {
        const verificationError = new Error(
          "Your account was created, but the verification email could not be sent. Use the resend option to try again.",
        );
        verificationError.authMessage = true;
        throw verificationError;
      }
      return credential;
    } catch (error) {
      if (
        error?.message === FIREBASE_CONFIG_MESSAGE ||
        error?.authMessage
      ) {
        throw error;
      }
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!user || user.isAnonymous) {
      throw new Error("Sign in with your email account to verify it.");
    }
    try {
      await sendEmailVerification(user);
    } catch (error) {
      throw new Error(getAuthErrorMessage(error));
    }
  }, [user]);

  const reloadUser = useCallback(async () => {
    if (!user) return;
    await reload(user);
    setUserRevision((revision) => revision + 1);
  }, [user]);

  const updateDisplayName = useCallback(
    async (displayName) => {
      if (!user) throw new Error("Sign in to update your profile.");
      try {
        await updateProfile(user, { displayName: displayName.trim() });
        setUserRevision((revision) => revision + 1);
      } catch (error) {
        throw new Error(getAuthErrorMessage(error));
      }
    },
    [user],
  );

  const changePassword = useCallback(
    async (currentPassword, nextPassword) => {
      if (!user?.email || !user.providerData.some((item) => item.providerId === "password")) {
        throw new Error("Password changes are managed by your sign-in provider.");
      }
      try {
        const credential = EmailAuthProvider.credential(
          user.email,
          currentPassword,
        );
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, nextPassword);
      } catch (error) {
        throw new Error(getAuthErrorMessage(error));
      }
    },
    [user],
  );

  const deleteAccount = useCallback(
    async (currentPassword) => {
      if (!user || user.isAnonymous) {
        throw new Error("Sign in to a personal account before deleting it.");
      }

      try {
        const providerIds = user.providerData.map((item) => item.providerId);
        if (providerIds.includes("password") && user.email) {
          if (!currentPassword) {
            throw new Error("Enter your current password to confirm deletion.");
          }
          await reauthenticateWithCredential(
            user,
            EmailAuthProvider.credential(user.email, currentPassword),
          );
        } else if (providerIds.includes("google.com")) {
          await reauthenticateWithPopup(user, new GoogleAuthProvider());
        } else {
          throw new Error(
            "Reauthenticate with your sign-in provider before deleting this account.",
          );
        }

        const token = await user.getIdToken(true);
        const response = await fetch("/api/account/delete", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error || "Account deletion could not be completed.",
          );
        }
        await firebaseSignOut(getClientAuth());
      } catch (error) {
        if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
        if (error instanceof Error && !error.code) throw error;
        throw new Error(getAuthErrorMessage(error));
      }
    },
    [user],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      return await signInWithPopup(getClientAuth(), new GoogleAuthProvider());
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    try {
      await sendPasswordResetEmail(getClientAuth(), email.trim());
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const resetPassword = useCallback(async (actionCode, password) => {
    try {
      const auth = getClientAuth();
      await verifyPasswordResetCode(auth, actionCode);
      await confirmPasswordReset(auth, actionCode, password);
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const signInAsGuest = useCallback(async () => {
    try {
      return await signInAnonymously(getClientAuth());
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(getClientAuth());
    } catch (error) {
      if (error?.message === FIREBASE_CONFIG_MESSAGE) throw error;
      throw new Error(getAuthErrorMessage(error));
    }
  }, []);

  const getIdToken = useCallback(async () => {
    if (!user) return null;
    return user.getIdToken();
  }, [user]);

  const api = useMemo(
    () => ({
      user,
      userRevision,
      loading,
      configured,
      configurationMessage: configured ? "" : FIREBASE_CONFIG_MESSAGE,
      signIn,
      register,
      signInWithGoogle,
      resendVerificationEmail,
      reloadUser,
      updateDisplayName,
      changePassword,
      deleteAccount,
      requestPasswordReset,
      resetPassword,
      signInAsGuest,
      signOut,
      getIdToken,
    }),
    [
      user,
      userRevision,
      loading,
      configured,
      signIn,
      register,
      signInWithGoogle,
      resendVerificationEmail,
      reloadUser,
      updateDisplayName,
      changePassword,
      deleteAccount,
      requestPasswordReset,
      resetPassword,
      signInAsGuest,
      signOut,
      getIdToken,
    ],
  );

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
