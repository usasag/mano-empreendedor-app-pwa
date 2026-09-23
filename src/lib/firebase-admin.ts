import {
    Auth,
    ServiceAccountCredential,
    WorkersKVStoreSingle,
    type Credential,
} from "firebase-auth-cloudflare-workers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createLogger } from "@/lib/logger";

const log = createLogger("firebase-admin");

// The official `firebase-admin` SDK cannot run on Cloudflare Workers: its
// `jwks-rsa` -> `jose` dependency has no `workerd` build, and Firestore's
// client speaks gRPC. This module replaces the parts we actually use with
// `firebase-auth-cloudflare-workers`, which is zero-dependency and built on
// Web Crypto. Firestore access was replaced by MongoDB (see src/lib/mongodb.ts).

// KV key under which Firebase's public JWKs are cached between requests.
const JWK_CACHE_KEY = "firebase-public-jwk";

// KV key for the Google OAuth access token minted from the service account.
const OAUTH_CACHE_KEY = "google-oauth-access-token";

// Google issues these for an hour. Retire ours early so a request never picks
// up a token that expires mid-flight.
const OAUTH_SAFETY_MARGIN_S = 300;

export function getProjectId(): string {
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) {
        throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set.");
    }
    return projectId;
}

function getServiceAccountJson(): string {
    const serviceAccount = process.env.SERVICE_ACCOUNT_KEY;
    if (!serviceAccount) {
        throw new Error("SERVICE_ACCOUNT_KEY is not set.");
    }
    return serviceAccount;
}

/** The package exports Credential but not its return shape, so mirror it. */
interface GoogleOAuthAccessToken {
    access_token: string;
    expires_in: number;
}

/** Token plus the moment it stops being safe to use, in epoch seconds. */
interface CachedToken {
    access_token: string;
    expires_at: number;
}

// Warm isolates skip even the KV read.
let memoryToken: CachedToken | null = null;

function stillValid(token: CachedToken | null): token is CachedToken {
    return Boolean(token && token.expires_at > Math.floor(Date.now() / 1000));
}

/**
 * A Credential that reuses Google's OAuth access token instead of minting one
 * per call.
 *
 * The stock ServiceAccountCredential signs a JWT and trades it at
 * oauth2.googleapis.com on *every* invocation. Since every session-cookie
 * creation and every push send goes through it, that put two extra network
 * round trips in front of each one — measured between 1s and 23s in production,
 * which made signing in feel broken.
 *
 * The token is cached in KV (shared across isolates and colos) and in memory.
 * It is a short-lived bearer credential rather than public data, so it lives
 * under its own key and is never returned to a client.
 */
class CachedServiceAccountCredential implements Credential {
    private readonly inner: ServiceAccountCredential;
    private readonly kv: KVNamespace | undefined;

    constructor(serviceAccountJson: string, kv: KVNamespace | undefined) {
        this.inner = new ServiceAccountCredential(serviceAccountJson);
        this.kv = kv;
    }

    async getAccessToken(): Promise<GoogleOAuthAccessToken> {
        const now = Math.floor(Date.now() / 1000);

        if (stillValid(memoryToken)) {
            return { access_token: memoryToken.access_token, expires_in: memoryToken.expires_at - now };
        }

        if (this.kv) {
            try {
                const cached = await this.kv.get<CachedToken>(OAUTH_CACHE_KEY, "json");
                if (stillValid(cached)) {
                    memoryToken = cached;
                    return { access_token: cached.access_token, expires_in: cached.expires_at - now };
                }
            } catch (err) {
                // A cache miss must never block authentication.
                log.warn("Could not read the cached OAuth token:", err);
            }
        }

        const fresh = await this.inner.getAccessToken();
        const expiresAt = now + Math.max(fresh.expires_in - OAUTH_SAFETY_MARGIN_S, 60);
        memoryToken = { access_token: fresh.access_token, expires_at: expiresAt };

        if (this.kv) {
            try {
                await this.kv.put(OAUTH_CACHE_KEY, JSON.stringify(memoryToken), {
                    // KV evicts it on its own, so a stale token cannot linger.
                    expirationTtl: Math.max(expiresAt - now, 60),
                });
            } catch (err) {
                log.warn("Could not cache the OAuth token:", err);
            }
        }

        return fresh;
    }
}

async function getCredential(): Promise<CachedServiceAccountCredential> {
    let kv: KVNamespace | undefined;
    try {
        const { env } = await getCloudflareContext({ async: true });
        kv = env.PUBLIC_JWK_CACHE_KV;
    } catch {
        // Outside the Worker runtime (scripts, tests) there is no binding —
        // the in-memory cache still applies.
    }
    return new CachedServiceAccountCredential(getServiceAccountJson(), kv);
}

/**
 * Google OAuth2 access token minted from the service account. Needed to call
 * Google REST APIs directly (e.g. FCM HTTP v1) now that firebase-admin — which
 * used to handle this — cannot run here.
 */
export async function getGoogleAccessToken(): Promise<string> {
    const credential = await getCredential();
    const { access_token } = await credential.getAccessToken();
    return access_token;
}

/**
 * Firebase Auth admin client. Async because the KV bindings used to cache
 * Firebase's signing keys and the OAuth token are only reachable through the
 * Cloudflare context.
 */
export async function getAdminAuth(): Promise<Auth> {
    const projectId = getProjectId();
    const { env } = await getCloudflareContext({ async: true });

    return Auth.getOrInitialize(
        projectId,
        WorkersKVStoreSingle.getOrInitialize(JWK_CACHE_KEY, env.PUBLIC_JWK_CACHE_KV),
        await getCredential()
    );
}
