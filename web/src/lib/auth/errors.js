const AUTH_MESSAGES = {
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account is currently disabled. Contact support.",
  "auth/user-not-found": "We couldn’t find an account with that email.",
  "auth/wrong-password": "That email and password combination doesn’t match.",
  "auth/invalid-credential": "That email and password combination doesn’t match.",
  "auth/email-already-in-use": "An account already uses this email.",
  "auth/weak-password": "Choose a stronger password with at least 8 characters.",
  "auth/popup-closed-by-user": "The sign-in window was closed before finishing.",
  "auth/popup-blocked": "Allow pop-ups to finish signing in with Google.",
  "auth/too-many-requests":
    "Too many attempts. Please wait a little while and try again.",
  "auth/network-request-failed":
    "We couldn’t reach the sign-in service. Check your connection and try again.",
  "auth/expired-action-code":
    "This link has expired. Request a new password reset email.",
  "auth/invalid-action-code":
    "This link is invalid or has already been used. Request a new one.",
  "auth/requires-recent-login":
    "For your security, sign in again before making this change.",
};

export function getAuthErrorMessage(error) {
  const code = error?.code;
  return (
    AUTH_MESSAGES[code] ??
    "We couldn’t complete that request. Please try again."
  );
}
