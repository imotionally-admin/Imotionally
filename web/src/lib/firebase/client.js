"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const requiredKeys = Object.keys(config);
const missingKeys = requiredKeys.filter((key) => !config[key]);

let client;

export function getFirebaseClientConfig() {
  return {
    configured: missingKeys.length === 0,
    missingKeys,
  };
}

export function getFirebaseClient() {
  if (missingKeys.length > 0) {
    return {
      configured: false,
      missingKeys,
      app: null,
      auth: null,
      db: null,
    };
  }

  if (!client) {
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    client = {
      configured: true,
      missingKeys: [],
      app,
      auth: getAuth(app),
      db: getFirestore(app),
    };
  }

  return client;
}
