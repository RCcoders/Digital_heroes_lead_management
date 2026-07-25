// Firebase Admin SDK — server-side only.
// Never import this file in client components.
// This file uses the service account key from environment variables.

import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";

let adminApp: App;
let adminAuth: Auth;
let adminDb: Firestore;

function initAdmin() {
  if (adminApp!) return;

  // Dynamically require to avoid including in client bundle
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { initializeApp, cert, getApps, getApp } = require("firebase-admin/app");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getAuth } = require("firebase-admin/auth");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getFirestore } = require("firebase-admin/firestore");

  if (getApps().length > 0) {
    adminApp = getApp();
  } else {
    const keyBase64 = process.env.FIREBASE_ADMIN_KEY_BASE64;

    if (keyBase64) {
      // Decode the base64-encoded service account JSON
      const serviceAccount = JSON.parse(
        Buffer.from(keyBase64, "base64").toString("utf8")
      );
      adminApp = initializeApp({ credential: cert(serviceAccount) });
    } else {
      // Fallback: use individual env vars
      const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

      if (!projectId || !clientEmail || !privateKey) {
        throw new Error(
          "Firebase Admin SDK: Missing credentials. Set FIREBASE_ADMIN_KEY_BASE64 or " +
          "FIREBASE_ADMIN_PROJECT_ID + FIREBASE_ADMIN_CLIENT_EMAIL + FIREBASE_ADMIN_PRIVATE_KEY."
        );
      }

      adminApp = initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
    }
  }

  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
}

export function getAdminAuth(): Auth {
  initAdmin();
  return adminAuth;
}

export function getAdminDb(): Firestore {
  initAdmin();
  return adminDb;
}
