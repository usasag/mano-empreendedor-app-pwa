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
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getCountFromServer } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { UserProfile, UserRole, UDVRegion, UserInterest } from "@/types";
import { createLogger } from "@/lib/logger";
import { analyticsTracker } from "@/lib/analytics/tracker";
import { CDU_ADMIN_EMAIL, CDU_ADMIN_UID } from "@/lib/constants";

const log = createLogger("auth");

interface AuthState {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    error: string | null;
    initialized: boolean;
    isLoggingOut: boolean;

    // Actions
    initialize: () => () => void;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (data: SignUpData) => Promise<void>;
    signInWithGoogle: () => Promise<{ needsProfileCompletion: boolean }>;
    signOut: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    completeProfile: (data: CompleteProfileData) => Promise<void>;
    clearError: () => void;
}

export interface SignUpData {
    email: string;
    password: string;
    displayName: string;
    phone: string;
    region: UDVRegion;
    nucleo_local: string;
    state?: string;
    stateName?: string;
    city?: string;
    outsideBrazil?: boolean;
    outsideBrazilLocation?: string;
    languagePreference?: "pt-BR" | "en-US";
    interests: UserInterest[];
}

export interface CompleteProfileData {
    displayName: string;
    phone: string;
    region: UDVRegion;
    nucleo_local: string;
    state?: string;
    stateName?: string;
    city?: string;
    outsideBrazil?: boolean;
    outsideBrazilLocation?: string;
    languagePreference?: "pt-BR" | "en-US";
    interests: UserInterest[];
}

const googleProvider = new GoogleAuthProvider();

async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const profileData = docSnap.data();
        
        // Count user's stores
        let storesCount = 0;
        try {
            const storesQuery = query(
                collection(db, "stores"),
                where("ownerId", "==", uid)
            );
            const countSnap = await getCountFromServer(storesQuery);
            storesCount = countSnap.data().count;
        } catch (error) {
            console.warn("Failed to count stores:", error);
        }

        const normalizedEmail = ((profileData?.email as string | undefined) || "").toLowerCase();
        const isCduAdmin = uid === CDU_ADMIN_UID || normalizedEmail === CDU_ADMIN_EMAIL;

        return {
            uid, 
            ...profileData,
            ...(isCduAdmin ? { role: "administrador" as UserRole } : {}),
            storesCount,
        } as UserProfile;
    }
    return null;
}

async function createUserProfile(
    uid: string,
    data: Partial<UserProfile>
): Promise<UserProfile> {
    log.info("Creating user profile for:", uid);
    const normalizedEmail = (data.email || "").toLowerCase();
    const isCduAdmin = uid === CDU_ADMIN_UID || normalizedEmail === CDU_ADMIN_EMAIL;
    const profile: Omit<UserProfile, "uid"> = {
        email: data.email || "",
        displayName: data.displayName || "",
        photoURL: data.photoURL || "",
        phone: data.phone || "",
        role: isCduAdmin ? ("administrador" as UserRole) : ("membro" as UserRole),
        region: data.region || "1ª Região",
        nucleo_local: data.nucleo_local || "",
        state: data.state || "",
        stateName: data.stateName || "",
        city: data.city || "",
        outsideBrazil: data.outsideBrazil || false,
        outsideBrazilLocation: data.outsideBrazilLocation || "",
        languagePreference: data.languagePreference || "pt-BR",
        interests: data.interests || [],
        badges: [],
        profileComplete: data.profileComplete ?? false,
        authProvider: data.authProvider || "email",
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const docRef = doc(db, "users", uid);
    await setDoc(docRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    log.info("User profile created successfully");

    return { uid, ...profile };
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    profile: null,
    loading: true,
    error: null,
    initialized: false,
    isLoggingOut: false,

    initialize: () => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    const profile = await fetchUserProfile(user.uid);
                    const normalizedEmail = (user.email || "").toLowerCase();
                    const isCduAdmin = user.uid === CDU_ADMIN_UID || normalizedEmail === CDU_ADMIN_EMAIL;
                    const effectiveProfile = isCduAdmin && profile
                        ? { ...profile, role: "administrador" as UserRole }
                        : profile;

                    if (isCduAdmin && profile?.role !== "administrador") {
                        try {
                            await updateDoc(doc(db, "users", user.uid), {
                                role: "administrador",
                                updatedAt: serverTimestamp(),
                            });
                        } catch (err) {
                            log.warn("Could not persist CDU admin role in profile document:", err);
                        }
                    }

                    set({ user, profile: effectiveProfile, loading: false, initialized: true });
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
            log.info("Signing in with email...");
            const cred = await signInWithEmailAndPassword(auth, email, password);
            const profile = await fetchUserProfile(cred.user.uid);
            set({ user: cred.user, profile, loading: false });
            void analyticsTracker.userLogin(
                {
                    userId: cred.user.uid,
                    userEmail: cred.user.email || undefined,
                    userRole: profile?.role,
                    region: profile?.region,
                },
                "email"
            );
        } catch (err: unknown) {
            log.error("Sign in failed:", err);
            const message =
                err instanceof Error ? err.message : "Erro ao fazer login";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signUp: async (data) => {
        set({ loading: true, error: null });
        try {
            log.info("Creating account with email...");
            const cred = await createUserWithEmailAndPassword(
                auth,
                data.email,
                data.password
            );
            await updateProfile(cred.user, { displayName: data.displayName });
            const profile = await createUserProfile(cred.user.uid, {
                email: data.email,
                displayName: data.displayName,
                phone: data.phone,
                region: data.region,
                nucleo_local: data.nucleo_local,
                state: data.state,
                stateName: data.stateName,
                city: data.city,
                outsideBrazil: data.outsideBrazil,
                outsideBrazilLocation: data.outsideBrazilLocation,
                languagePreference: data.languagePreference,
                interests: data.interests,
                profileComplete: true,
                authProvider: "email",
            });
            set({ user: cred.user, profile, loading: false });
            void analyticsTracker.userSignup({
                userId: cred.user.uid,
                userEmail: data.email,
                userRole: profile.role,
                region: profile.region,
            });
        } catch (err: unknown) {
            log.error("Sign up failed:", err);
            const message =
                err instanceof Error ? err.message : "Erro ao criar conta";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signInWithGoogle: async () => {
        set({ loading: true, error: null });
        try {
            log.info("Starting Google sign-in...");
            const cred = await signInWithPopup(auth, googleProvider);
            log.info("Google sign-in successful, fetching profile...");
            let profile = await fetchUserProfile(cred.user.uid);
            if (!profile) {
                log.info("Creating new profile for Google user...");
                profile = await createUserProfile(cred.user.uid, {
                    email: cred.user.email || "",
                    displayName: cred.user.displayName || "",
                    photoURL: cred.user.photoURL || "",
                    profileComplete: false,
                    authProvider: "google",
                });
            }
            set({ user: cred.user, profile, loading: false });
            void analyticsTracker.userLogin(
                {
                    userId: cred.user.uid,
                    userEmail: cred.user.email || undefined,
                    userRole: profile?.role,
                    region: profile?.region,
                },
                "google"
            );
            return { needsProfileCompletion: !profile.profileComplete };
        } catch (err: unknown) {
            log.error("Google sign-in failed:", err);
            const message =
                err instanceof Error ? err.message : "Erro ao fazer login com Google";
            set({ loading: false, error: message });
            throw err;
        }
    },

    completeProfile: async (data) => {
        const { user } = get();
        if (!user) throw new Error("Usuário não autenticado");

        set({ loading: true, error: null });
        try {
            await updateProfile(user, { displayName: data.displayName });

            const docRef = doc(db, "users", user.uid);
            const updates = {
                displayName: data.displayName,
                phone: data.phone,
                region: data.region,
                nucleo_local: data.nucleo_local,
                state: data.state,
                stateName: data.stateName,
                city: data.city,
                outsideBrazil: data.outsideBrazil,
                outsideBrazilLocation: data.outsideBrazilLocation,
                interests: data.interests,
                profileComplete: true,
                updatedAt: serverTimestamp(),
                ...(data.languagePreference ? { languagePreference: data.languagePreference } : {}),
            };
            await updateDoc(docRef, updates);

            const profile = await fetchUserProfile(user.uid);
            set({ profile, loading: false });
            void analyticsTracker.profileCompleted({
                userId: user.uid,
                userEmail: user.email || undefined,
                userRole: profile?.role,
                region: profile?.region,
            });
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Erro ao completar perfil";
            set({ loading: false, error: message });
            throw err;
        }
    },

    signOut: async () => {
        set({ loading: true, isLoggingOut: true });
        try {
            const current = get();
            // Call analytics BEFORE unauthenticating
            void analyticsTracker.userLogout({
                userId: current.user?.uid,
                userEmail: current.user?.email || undefined,
                userRole: current.profile?.role,
                region: current.profile?.region,
            });
            // Then sign out
            await firebaseSignOut(auth);
            set({ user: null, profile: null, loading: false, isLoggingOut: false });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Erro ao sair";
            set({ loading: false, error: message, isLoggingOut: false });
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
