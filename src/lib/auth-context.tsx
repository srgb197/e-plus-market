"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase/client";

export interface CustomerProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  emailVerified: boolean;
}

interface SignUpInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: CustomerProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  signUp: (input: SignUpInput) => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  resendVerification: () => Promise<{ ok: boolean; message: string }>;
  refreshVerification: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  const loadProfile = useCallback(async (fbUser: User): Promise<CustomerProfile> => {
    const db = getFirebaseDb();
    let phone = "";
    let fullName = fbUser.displayName || "";
    if (db) {
      try {
        const snap = await getDoc(doc(db, "users", fbUser.uid));
        if (snap.exists()) {
          const data = snap.data() as { phone?: string; fullName?: string };
          phone = data.phone || phone;
          fullName = data.fullName || fullName;
        }
      } catch {
        // Ignore profile fetch error if rules not yet deployed
      }
    }
    return {
      uid: fbUser.uid,
      email: fbUser.email || "",
      fullName,
      phone,
      emailVerified: fbUser.emailVerified,
    };
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      const profile = await loadProfile(fbUser);
      setUser(profile);
      setLoading(false);
    });
    return unsub;
  }, [loadProfile]);

  const signUp = useCallback(async (input: SignUpInput): Promise<{ error?: string }> => {
    const auth = getFirebaseAuth();
    if (!auth) {
      return {
        error:
          "Firebase is not configured yet. Add your NEXT_PUBLIC_FIREBASE_* keys to .env.local or Vercel.",
      };
    }
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        input.email.trim(),
        input.password
      );
      await updateProfile(cred.user, { displayName: input.fullName.trim() });

      const db = getFirebaseDb();
      if (db) {
        try {
          await setDoc(doc(db, "users", cred.user.uid), {
            fullName: input.fullName.trim(),
            email: input.email.trim(),
            phone: input.phone.trim(),
            createdAt: new Date().toISOString(),
          });
        } catch {
          // Non-fatal if Firestore not yet initialized
        }
      }

      await sendEmailVerification(cred.user);

      setUser({
        uid: cred.user.uid,
        email: cred.user.email || input.email.trim(),
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        emailVerified: cred.user.emailVerified,
      });
      return {};
    } catch (err) {
      const code = (err as { code?: string }).code || "";
      if (code === "auth/email-already-in-use") return { error: "This email is already registered." };
      if (code === "auth/weak-password") return { error: "Password must be at least 6 characters." };
      if (code === "auth/invalid-email") return { error: "Please enter a valid email address." };
      return { error: "Could not create account. Please try again." };
    }
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        return {
          error:
            "Firebase is not configured yet. Add your NEXT_PUBLIC_FIREBASE_* keys to .env.local or Vercel.",
        };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await loadProfile(cred.user);
        setUser(profile);
        return {};
      } catch (err) {
        const code = (err as { code?: string }).code || "";
        if (
          code === "auth/invalid-credential" ||
          code === "auth/wrong-password" ||
          code === "auth/user-not-found"
        ) {
          return { error: "Invalid email or password." };
        }
        return { error: "Could not sign in. Please try again." };
      }
    },
    [loadProfile]
  );

  const signOut = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  }, []);

  const resendVerification = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) {
      return { ok: false, message: "Please sign in first." };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true, message: "Verification email sent. Check your inbox and spam folder." };
    } catch {
      return { ok: false, message: "Please wait a moment before requesting another email." };
    }
  }, []);

  const refreshVerification = useCallback(async (): Promise<boolean> => {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) return false;
    try {
      await auth.currentUser.reload();
      const verified = auth.currentUser.emailVerified;
      setUser((prev) => (prev ? { ...prev, emailVerified: verified } : prev));
      return verified;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      firebaseReady: isFirebaseConfigured,
      signUp,
      signIn,
      signOut,
      resendVerification,
      refreshVerification,
    }),
    [user, loading, signUp, signIn, signOut, resendVerification, refreshVerification]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
