"use client";

import { create } from "zustand";
import {
    onIdTokenChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    updateProfile,
    type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { UserProfile, UDVRegion, UserInterest } from "@/types";
import { createLogger } from "@/lib/logger";
import { analyticsTracker } from "@/lib/analytics/tracker";
import {
    getUserProfile,
    createUserProfile,
    updateUserProfile,
} from "@/features/users/services";

const log = createLogger("auth");

/**
 * Exchange the current Firebase ID token for an HttpOnly session cookie so
 * server actions / route handlers can verify identity + role server-side
 * (see src/lib/auth/server.ts). Errors are swallowed so auth flow never breaks.
 */
/**
 * When we last exchanged an ID token for a session cookie, per user.
 *
 * Minting is expensive — the Worker signs a service-account JWT, trades it for
 * a Google OAuth token and calls the Identity Toolkit, with no cache in
 * between; measured at 1s to 23s in production. The cookie it produces lasts 14
 * days, so doing this on every page load was paying a large, highly variable
 * cost for nothing. The cookie itself is HttpOnly and unreadable from here, so
 * we remember the mint time instead.
 */
const MINT_KEY = "pf.session.mintedAt";
const REMINT_AFTER_MS = 6 * 60 * 60 * 1000; // cookie lives 14 days; refresh well inside that

function sessionMintedRecently(uid: string): boolean {
    if (typeof window === "undefined") return false;
    try {
        const raw = window.localStorage.getItem(`${MINT_KEY}.${uid}`);
        return Boolean(raw) && Date.now() - Number(raw) < REMINT_AFTER_MS;
    } catch {
        return false;
    }
}

function rememberSessionMint(uid: string): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(`${MINT_KEY}.${uid}`, String(Date.now()));
    } catch {
        /* private mode — we simply mint again next time */
    }
}

function forgetSessionMint(): void {
    if (typeof window === "undefined") return;
    try {
        Object.keys(window.localStorage)
            .filter((k) => k.startsWith(MINT_KEY))
            .forEach((k) => window.localStorage.removeItem(k));
    } catch {
        /* nothing to clean */
    }
}

async function establishSession(idToken: string): Promise<boolean> {
    if (!idToken) return false;
    try {
        // Token via Authorization header (not a JSON body) so transport/proxy
        // layers that may strip request bodies can't break session creation.
        const res = await fetch("/api/auth/session", {
            method: "POST",
            headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
            // Previously the response was ignored, so a failure here left the
            // user signed in on the client with no server session — every
            // authenticated server action then failed with an opaque error.
            log.error(
                `Session cookie was not created (HTTP ${res.status}). Server-side actions will be unauthenticated.`
            );
            return false;
        }
        return true;
    } catch (err) {
        log.error("Failed to establish session cookie:", err);
        return false;
    }
}

/**
 * Mint the session cookie and fail loudly. Sign-up must call this before its
 * first authenticated server action: those actions verify the caller against
 * the cookie, and the auth listener that normally mints it races
 * with the rest of the sign-up flow.
 */
async function establishSessionOrThrow(idToken: string): Promise<void> {
    if (!(await establishSession(idToken))) {
        throw new Error(
            "Não foi possível iniciar sua sessão. Verifique sua conexão e tente novamente."
        );
    }
}

async function clearSession(): Promise<void> {
    try {
        await fetch("/api/auth/session", { method: "DELETE" });
        forgetSessionMint();
    } catch (err) {
        log.error("Failed to clear session cookie:", err);
    }
}

/**
 * Guarantee a profile exists for a signed-in account.
 *
 * Creating the Firebase account and writing the MongoDB profile are two steps,
 * and anything failing between them used to leave a person unable to register
 * again (the e-mail is taken) and unable to use the app (no profile). Rather
 * than patch each entry point, every path that lands on a signed-in user comes
 * through here, so a half-finished sign-up repairs itself on the next load.
 */
async function ensureProfile(
    user: User,
    authProvider: "email" | "google"
): Promise<UserProfile | null> {
    const existing = await getUserProfile(user.uid);
    if (existing) return existing;

    log.warn("Signed-in account has no profile — creating it:", user.uid);
    return createUserProfile(user.uid, {
        email: user.email || "",
        displayName: user.displayName || "",
        photoURL: user.photoURL || "",
        // Deliberately incomplete: the app then walks them through the missing
        // fields instead of inventing a region and phone.
        profileComplete: false,
        authProvider,
    });
}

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

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    profile: null,
    loading: true,
    error: null,
    initialized: false,
    isLoggingOut: false,

    initialize: () => {
        // onIdTokenChanged, not onAuthStateChanged: it fires on sign-in and
        // sign-out like the latter, but ALSO every time Firebase silently
        // refreshes the ID token (roughly hourly). The server session cookie
        // lasts 14 days, so with the auth-state listener alone a PWA left
        // installed and never reloaded would keep looking signed in on the
        // client while every server action started failing. Re-minting on each
        // token refresh keeps the cookie continuously fresh.
        let lastUid: string | null = null;
        const unsubscribe = onIdTokenChanged(auth, async (user) => {
            if (user) {
                const isSameUser = lastUid === user.uid;
                lastUid = user.uid;
                try {
                    const idToken = await user.getIdToken();
                    if (isSameUser) {
                        // Token refresh for a user we already have. The cookie
                        // outlives many refreshes, so only renew it when ours
                        // is getting old.
                        if (!sessionMintedRecently(user.uid)) {
                            if (await establishSession(idToken)) rememberSessionMint(user.uid);
                        }
                        set({ user });
                        return;
                    }
                    // A returning visitor already holds a valid cookie, so the
                    // profile can be fetched straight away and the slow mint
                    // skipped entirely. Only when that fails — cookie missing,
                    // expired or revoked — do we pay for a new one and retry.
                    let profile = null;
                    if (sessionMintedRecently(user.uid)) {
                        try {
                            profile = await getUserProfile(user.uid);
                        } catch {
                            profile = null;
                        }
                    }
                    if (!profile) {
                        if (await establishSession(idToken)) rememberSessionMint(user.uid);
                        profile = await ensureProfile(
                            user,
                            user.providerData?.[0]?.providerId === "google.com" ? "google" : "email"
                        );
                    }
                    set({ user, profile, loading: false, initialized: true });
                } catch {
                    set({ user, profile: null, loading: false, initialized: true });
                }
            } else {
                lastUid = null;
                await clearSession();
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
            // Mint the session cookie first — getUserProfile authorizes against
            // it, and the auth listener races with this flow.
            await establishSessionOrThrow(await cred.user.getIdToken(true));
            rememberSessionMint(cred.user.uid);
            const profile = await ensureProfile(cred.user, "email");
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
            // createUserProfile verifies the caller owns this uid, so the
            // session cookie has to exist before we call it.
            await establishSessionOrThrow(await cred.user.getIdToken());
            rememberSessionMint(cred.user.uid);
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
            // Refresh so the role custom claim set during creation is in the
            // token, then re-mint the cookie from that refreshed token.
            await establishSession(await cred.user.getIdToken(true));
            set({ user: cred.user, profile, loading: false });
            void analyticsTracker.userSignup({
                userId: cred.user.uid,
                userEmail: data.email,
                userRole: profile.role,
                region: profile.region,
            });
        } catch (err: unknown) {
            log.error("Sign up failed:", err);
            // Two different situations, and each needs its own instruction.
            // Signing in resolves both, because it now finishes any profile
            // that was left half-written.
            const code = (err as { code?: string })?.code;
            let message: string;
            if (code === "auth/email-already-in-use") {
                message = "Este e-mail já tem uma conta. Vá para a tela de entrar e faça login — se o cadastro tiver ficado incompleto, terminamos ele para você.";
            } else if (Boolean(auth.currentUser)) {
                // The Firebase account exists but a later step failed, so the
                // person can no longer register with this e-mail.
                message = "Sua conta foi criada, mas não conseguimos finalizar o cadastro. Volte para a tela de entrar e faça login com este e-mail e senha — vamos concluir o resto automaticamente.";
            } else {
                message = err instanceof Error ? err.message : "Erro ao criar conta";
            }
            set({ loading: false, error: message });
            throw new Error(message);
        }
    },

    signInWithGoogle: async () => {
        set({ loading: true, error: null });
        try {
            log.info("Starting Google sign-in...");
            const cred = await signInWithPopup(auth, googleProvider);
            log.info("Google sign-in successful, fetching profile...");
            // Same ordering requirement as sign-up: the profile services below
            // authorize against the session cookie.
            await establishSessionOrThrow(await cred.user.getIdToken());
            rememberSessionMint(cred.user.uid);
            const profile = await ensureProfile(cred.user, "google");
            // Ensure the role custom claim is in the token, and in the cookie.
            await establishSession(await cred.user.getIdToken(true));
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
            // No profile means the creation itself failed; sending them to
            // complete it is the recoverable path.
            return { needsProfileCompletion: !profile?.profileComplete };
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

            await updateUserProfile(user.uid, {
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
                ...(data.languagePreference ? { languagePreference: data.languagePreference } : {}),
            });

            const profile = await getUserProfile(user.uid);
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
