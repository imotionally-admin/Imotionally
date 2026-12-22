"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getFirebaseClient } from "@/lib/firebase/client";

function getUserCollections(uid) {
  const { db, configured } = getFirebaseClient();
  if (!configured || !db) {
    throw new Error("Account storage is not configured.");
  }
  const userRef = doc(db, "users", uid);
  return {
    userRef,
    addressCollection: collection(userRef, "addresses"),
    orderCollection: collection(userRef, "orders"),
    storyCollection: collection(userRef, "stories"),
  };
}

function normalizeDocuments(snapshot) {
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function getAccountData(uid) {
  const {
    userRef,
    addressCollection,
    orderCollection,
    storyCollection,
  } = getUserCollections(uid);
  const [profileSnapshot, addressesSnapshot, ordersSnapshot, storiesSnapshot] =
    await Promise.all([
      getDoc(userRef),
      getDocs(addressCollection),
      getDocs(orderCollection),
      getDocs(storyCollection),
    ]);

  const profile = profileSnapshot.exists() ? profileSnapshot.data() : {};
  const orders = normalizeDocuments(ordersSnapshot)
    .sort((first, second) => {
      const firstDate = first.createdAt?.toMillis?.() ?? 0;
      const secondDate = second.createdAt?.toMillis?.() ?? 0;
      return secondDate - firstDate;
    })
    .slice(0, 100);

  return {
    profile,
    addresses: normalizeDocuments(addressesSnapshot),
    orders,
    stories: normalizeDocuments(storiesSnapshot),
  };
}

export async function saveAccountProfile(uid, profile) {
  const { userRef } = getUserCollections(uid);
  await setDoc(
    userRef,
    {
      displayName: profile.displayName.trim(),
      marketingOptIn: Boolean(profile.marketingOptIn),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function saveAccountAddress(uid, address, addressId) {
  const { addressCollection } = getUserCollections(uid);
  const value = {
    label: address.label.trim(),
    fullName: address.fullName.trim(),
    phone: address.phone.trim(),
    line1: address.line1.trim(),
    line2: address.line2.trim(),
    city: address.city.trim(),
    state: address.state,
    postalCode: address.postalCode.trim(),
    country: "IN",
    updatedAt: serverTimestamp(),
  };

  if (addressId) {
    await setDoc(doc(addressCollection, addressId), value, { merge: true });
    return addressId;
  }
  const saved = await addDoc(addressCollection, {
    ...value,
    createdAt: serverTimestamp(),
  });
  return saved.id;
}

export async function deleteAccountAddress(uid, addressId) {
  const { addressCollection } = getUserCollections(uid);
  await deleteDoc(doc(addressCollection, addressId));
}

export async function savePersonalizationStory(uid, slug, draft) {
  const { storyCollection } = getUserCollections(uid);
  await setDoc(
    doc(storyCollection, slug),
    {
      slug,
      draft,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
