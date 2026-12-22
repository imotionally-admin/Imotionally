import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const requiredEnv = [
  "FIREBASE_ADMIN_PROJECT_ID",
  "FIREBASE_ADMIN_CLIENT_EMAIL",
  "FIREBASE_ADMIN_PRIVATE_KEY",
];

export function getFirebaseAdmin() {
  const missing = requiredEnv.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    const error = new Error(
      `Server integrations are not configured: ${missing.join(", ")}.`,
    );
    error.code = "INTEGRATION_CONFIG_MISSING";
    throw error;
  }

  const app =
    getApps().find((item) => item.name === "imotionally-admin") ??
    initializeApp(
      {
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(
            /\\n/g,
            "\n",
          ),
        }),
      },
      "imotionally-admin",
    );

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
