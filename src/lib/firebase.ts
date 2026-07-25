// ── Firebase Client SDK ───────────────────────────────────────────────────────
// IMPORTANT: This file exports GETTER FUNCTIONS, not singleton values.
//
// During `next build`, Next.js runs SSR for all pages. Firebase's initializeApp()
// requires a valid API key — unavailable at build time (no .env.local on CI).
//
// FIX: Never call initializeApp() at module-import time. Export getter functions
// that are called at runtime (inside useEffect, event handlers, etc.) instead.
// This means `getFirebaseAuth()` and `getFirebaseDb()` are only invoked in the
// browser, not during server-side prerendering at build time.

import { type FirebaseApp, getApps, initializeApp } from "firebase/app";
import { type Auth, getAuth } from "firebase/auth";
import { type Firestore, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// ── Memoized singletons ───────────────────────────────────────────────────────
let _app: FirebaseApp | undefined;
let _auth: Auth | undefined;
let _db: Firestore | undefined;

/** Returns the Firebase App singleton, initializing it on first call. */
export function getFirebaseApp(): FirebaseApp {
  if (_app) return _app;
  _app = getApps()[0] ?? initializeApp(firebaseConfig);
  return _app;
}

/**
 * Returns the Firebase Auth singleton.
 * MUST be called at runtime (e.g., inside useEffect or event handlers),
 * NOT at module-import time.
 */
export function getClientAuth(): Auth {
  if (_auth) return _auth;
  _auth = getAuth(getFirebaseApp());

  if (
    typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true"
  ) {
    const { connectAuthEmulator } = require("firebase/auth");
    // Default auth emulator port is 9099
    connectAuthEmulator(_auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }

  return _auth;
}

/**
 * Returns the Firestore singleton.
 * MUST be called at runtime, NOT at module-import time.
 */
export function getClientDb(): Firestore {
  if (_db) return _db;
  _db = getFirestore(getFirebaseApp());

  if (
    typeof window !== "undefined" &&
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true" &&
    !(_db as unknown as { _settings?: { host?: string } })
      ._settings?.host?.includes("127.0.0.1")
  ) {
    const { connectFirestoreEmulator } = require("firebase/firestore");
    connectFirestoreEmulator(_db, "127.0.0.1", 8080);
  }

  return _db;
}
