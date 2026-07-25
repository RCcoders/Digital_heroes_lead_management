"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase";
import type { AuthUser, UserRole } from "@/types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  /** Call after login to force-refresh the ID token and pick up the new role claim */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function resolveUser(
    firebaseUser: import("firebase/auth").User | null
  ) {
    if (!firebaseUser) {
      setUser(null);
      setLoading(false);
      return;
    }

    // Force-refresh to pick up any custom claim changes (role)
    const idTokenResult = await firebaseUser.getIdTokenResult(true);
    const role = (idTokenResult.claims.role as UserRole) ?? null;

    setUser({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName,
      role,
    });
    setLoading(false);
  }

  useEffect(() => {
    // getClientAuth() is called here — inside useEffect — so it only runs
    // in the browser, never during server-side rendering at build time.
    const auth = getClientAuth();
    const unsubscribe = onAuthStateChanged(auth, resolveUser);
    return unsubscribe;
  }, []);

  async function signOut() {
    const auth = getClientAuth();
    await firebaseSignOut(auth);
    setUser(null);
  }

  async function refreshUser() {
    const auth = getClientAuth();
    if (auth.currentUser) {
      await resolveUser(auth.currentUser);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}

/** Returns the Firebase ID token for the current user (for API Authorization headers) */
export async function getIdToken(): Promise<string | null> {
  const auth = getClientAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return currentUser.getIdToken();
}
