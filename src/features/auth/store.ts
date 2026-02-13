"use client";

import { create } from "zustand";
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    updateProfile,
    type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { UserProfile, UserRole, BrazilRegion } from "@/types";

interface AuthState {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    error: string | null;
    initialized: boolean;

    // Actions
    initialize: () => () => void;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (data: SignUpData) => Promise<void>;
    signInWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    clearError: () => void;
}

export interface SignUpData {
    email: string;
    password: string;
    displayName: string;
    region: BrazilRegion;
    nucleo_local: string;
}

const googleProvider = new GoogleAuthProvider();

async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { uid, ...docSnap.data() } as UserProfile;
    }
    return null;
}

async function createUserProfile(
    uid: string,
    data: Partial<UserProfile>
): Promise<UserProfile> {
    const profile: Omit<UserProfile, "uid"> = {
        email: data.email || "",
        displayName: data.displayName || "",
        photoURL: data.photoURL || "",
        role: "member" as UserRole,
        region: data.region || "Sudeste",
        nucleo_local: data.nucleo_local || "",
        badges: [],
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const docRef = doc(db, "users", uid);
    await setDoc(docRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    return { uid, ...profile };
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    profile: null,
    loading: true,
    error: null,
    initialized: false,

    initialize: () => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    const profile = await fetchUserProfile(user.uid);
                    set({ user, profile, loading: false, initialized: true });
                } catch {
                    set({ user, profile: null, loading: false, initialized: true });
                }
            } else {
                set({ user: null, profile: null, loading: false, initialized: true });
            }
        });
        return unsubscribe;
    },

    signIn: async (email, password) => {
        set({ loading: true, error: null });
        try {
            const cred = await signInWithEmailAndPassword(auth, email, password);
            const profile = await fetchUserProfile(cred.user.uid);
            set({ user: cred.user, profile, loading: false });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Erro ao fazer login";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signUp: async (data) => {
        set({ loading: true, error: null });
        try {
            const cred = await createUserWithEmailAndPassword(
                auth,
                data.email,
                data.password
            );
            await updateProfile(cred.user, { displayName: data.displayName });
            const profile = await createUserProfile(cred.user.uid, {
                email: data.email,
                displayName: data.displayName,
                region: data.region,
                nucleo_local: data.nucleo_local,
            });
            set({ user: cred.user, profile, loading: false });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Erro ao criar conta";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signInWithGoogle: async () => {
        set({ loading: true, error: null });
        try {
            const cred = await signInWithPopup(auth, googleProvider);
            let profile = await fetchUserProfile(cred.user.uid);
            if (!profile) {
                profile = await createUserProfile(cred.user.uid, {
                    email: cred.user.email || "",
                    displayName: cred.user.displayName || "",
                    photoURL: cred.user.photoURL || "",
                });
            }
            set({ user: cred.user, profile, loading: false });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Erro ao fazer login com Google";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signOut: async () => {
        set({ loading: true });
        try {
            await firebaseSignOut(auth);
            set({ user: null, profile: null, loading: false });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Erro ao sair";
            set({ loading: false, error: message });
        }
    },

    resetPassword: async (email) => {
        set({ loading: true, error: null });
        try {
            await sendPasswordResetEmail(auth, email);
            set({ loading: false });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Erro ao enviar email";
            set({ loading: false, error: message });
            throw err;
        }
    },

    clearError: () => set({ error: null }),
}));
