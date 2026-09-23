"use server";

import { mongoDb } from "@/lib/mongodb";
import { getAdminAuth } from "@/lib/firebase-admin";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { CDU_ADMIN_EMAIL, CDU_ADMIN_UID } from "@/lib/constants";
import { getStoreCountByOwner } from "@/features/marketplace/services";
import { requireUser, requireAdmin } from "@/lib/auth/server";
import type { UserProfile, UserRole, UserInterest } from "@/types/user";
import type { NotificationPreferences } from "@/types/notification";

const log = createLogger("users");
const USERS_COLLECTION = "users";

/** Allow the action only for the target user themselves or an administrator. */
async function requireSelfOrAdmin(uid: string) {
    const me = await requireUser();
    if (me.uid !== uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    return me;
}

type UserDoc = Omit<UserProfile, "uid" | "createdAt" | "updatedAt" | "storesCount"> & {
    _id: string;
    uid?: string;
    createdAt: string;
    updatedAt: string;
};

function isCduAdmin(uid: string, email?: string): boolean {
    return uid === CDU_ADMIN_UID || (email || "").toLowerCase() === CDU_ADMIN_EMAIL;
}

function mapUser(doc: UserDoc, storesCount = 0): UserProfile {
    const { _id, uid: _uid, createdAt, updatedAt, ...rest } = doc;
    void _uid;
    return {
        ...rest,
        uid: _id,
        storesCount,
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
    };
}

/**
 * Mirror a user's role into a Firebase Auth custom claim so the role travels
 * inside the ID token / session cookie, which is what server-side authorization
 * (src/lib/auth/server.ts) reads. The client must refresh its ID token to see
 * changes.
 */
async function syncRoleClaim(uid: string, role: UserRole): Promise<void> {
    try {
        const adminAuth = await getAdminAuth();
        const userRecord = await adminAuth.getUser(uid);
        const existing = (userRecord.customClaims || {}) as Record<string, unknown>;
        await adminAuth.setCustomUserClaims(uid, { ...existing, role });
    } catch (err) {
        log.warn("Failed to set role custom claim for", uid, err);
    }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    // Profiles carry e-mail, phone and city; only the owner or an admin reads one.
    await requireSelfOrAdmin(uid);
    const doc = await mongoDb.collection<UserDoc>(USERS_COLLECTION).findOne({ _id: uid });
    if (!doc) return null;

    let storesCount = 0;
    try {
        storesCount = await getStoreCountByOwner(uid);
    } catch (err) {
        log.warn("Failed to count stores for", uid, err);
    }

    const profile = mapUser(doc, storesCount);

    // CDU admin is always an administrator; enforce + persist role/claim if drifted.
    if (isCduAdmin(uid, profile.email) && profile.role !== "administrador") {
        try {
            await applyUserRole(uid, "administrador");
        } catch (err) {
            log.warn("Could not persist CDU admin role:", err);
        }
        return { ...profile, role: "administrador" };
    }

    return profile;
}

/**
 * Fields a user may supply when their own profile is first created.
 *
 * `role` is deliberately excluded. This is a "use server" module, so every
 * export is a publicly callable endpoint — accepting a caller-supplied role
 * here let anyone register and hand themselves "administrador", which
 * syncRoleClaim then wrote into the Firebase custom claim that requireAdmin()
 * trusts. The role is derived server-side only.
 */
export type NewUserProfileInput = Omit<Partial<UserProfile>, "role" | "badges" | "storesCount">;

export async function createUserProfile(
    uid: string,
    data: NewUserProfileInput
): Promise<UserProfile> {
    // The caller must be the very user being created (or an admin). Callers in
    // the sign-up flow mint the session cookie before reaching this point.
    const me = await requireSelfOrAdmin(uid);
    log.info("Creating user profile for:", uid);
    const email = data.email || "";
    // isCduAdmin matches on e-mail as well as uid, so the address it judges has
    // to be the verified one from the session — not the one in `data`, which
    // the caller writes. Otherwise sending the CDU admin's address as your own
    // e-mail was a second route to "administrador", right past the dropped
    // `role` field. `me` is the target user here except when an admin creates
    // the profile, and an admin passing the CDU address is not an escalation.
    const verifiedEmail = me.uid === uid ? me.email || "" : email;
    const role: UserRole = isCduAdmin(uid, verifiedEmail) ? "administrador" : "membro";
    const now = new Date().toISOString();

    const base = {
        email,
        displayName: data.displayName || "",
        photoURL: data.photoURL || "",
        phone: data.phone || "",
        role,
        region: data.region || ("1ª Região" as UserProfile["region"]),
        nucleo_local: data.nucleo_local || "",
        state: data.state || "",
        stateName: data.stateName || "",
        city: data.city || "",
        outsideBrazil: data.outsideBrazil || false,
        outsideBrazilLocation: data.outsideBrazilLocation || "",
        languagePreference: data.languagePreference || ("pt-BR" as const),
        interests: data.interests || [],
        badges: [] as string[],
        profileComplete: data.profileComplete ?? false,
        authProvider: data.authProvider || "email",
    };

    await mongoDb.collection(USERS_COLLECTION).insertOne(
        removeUndefined({ _id: uid, uid, ...base, createdAt: now, updatedAt: now })
    );
    await syncRoleClaim(uid, role);
    log.info("User profile created:", uid);

    return {
        uid,
        ...base,
        storesCount: 0,
        createdAt: new Date(now),
        updatedAt: new Date(now),
    };
}

export async function updateUserProfile(
    uid: string,
    data: Partial<UserProfile>
): Promise<void> {
    const me = await requireSelfOrAdmin(uid);
    // Only administrators may change roles; prevent self-escalation.
    const roleChange = data.role && me.role === "administrador" ? data.role : undefined;

    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        role: roleChange,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.uid;
    delete updateData._id;
    delete updateData.storesCount;
    delete updateData.createdAt;

    await mongoDb.collection(USERS_COLLECTION).updateOne({ _id: uid }, { $set: updateData });

    if (roleChange) {
        await syncRoleClaim(uid, roleChange);
    }
}

/** Internal: apply a role without authorization (used by trusted bootstrap
 * paths like the CDU-admin self-heal in getUserProfile). Not exported. */
/**
 * Role is a single slot, so promoting a seller to "organizador" would drop the
 * grant that put "Minhas Lojas" in their sidebar. The sidebar also honours
 * `interests`, so the capability is carried over there before the role changes
 * — otherwise the person silently loses their store menu and has no idea why.
 */
const ROLE_CAPABILITY: Partial<Record<UserRole, UserInterest>> = {
    vendedor: "vendedor",
    instrutor: "instrutor",
};

async function applyUserRole(uid: string, role: UserRole): Promise<void> {
    const current = await mongoDb
        .collection<UserDoc>(USERS_COLLECTION)
        .findOne({ _id: uid });

    const update: Record<string, unknown> = { role, updatedAt: new Date().toISOString() };

    const previousCapability = current?.role ? ROLE_CAPABILITY[current.role] : undefined;
    if (previousCapability && previousCapability !== ROLE_CAPABILITY[role]) {
        const interests = current?.interests || [];
        if (!interests.includes(previousCapability)) {
            update.interests = [...interests, previousCapability];
        }
    }

    await mongoDb.collection(USERS_COLLECTION).updateOne({ _id: uid }, { $set: update });
    await syncRoleClaim(uid, role);
}

export async function setUserRole(uid: string, role: UserRole): Promise<void> {
    await requireAdmin();
    await applyUserRole(uid, role);
}

export async function listUsers(opts?: {
    limitCount?: number;
    beforeCreatedAt?: string;
}): Promise<UserProfile[]> {
    await requireAdmin();
    const filter: Record<string, unknown> = {};
    if (opts?.beforeCreatedAt) {
        filter.createdAt = { $lt: opts.beforeCreatedAt };
    }
    const docs = await mongoDb.collection<UserDoc>(USERS_COLLECTION).find(filter, {
        sort: { createdAt: -1 },
        limit: opts?.limitCount || 50,
    });
    return docs.map((d) => mapUser(d));
}

export async function countUsers(): Promise<number> {
    await requireAdmin();
    return mongoDb.collection(USERS_COLLECTION).count({});
}

export async function addFcmToken(
    uid: string,
    token: string,
    maxTokens = 3
): Promise<void> {
    await requireSelfOrAdmin(uid);
    const doc = await mongoDb.collection<UserDoc>(USERS_COLLECTION).findOne({ _id: uid });
    if (!doc) return;

    const existing = Array.isArray(doc.fcmTokens)
        ? doc.fcmTokens.filter((t): t is string => typeof t === "string" && t.length > 0)
        : [];
    const normalized = Array.from(new Set([token, ...existing.filter((t) => t !== token)])).slice(
        0,
        maxTokens
    );

    await mongoDb.collection(USERS_COLLECTION).updateOne(
        { _id: uid },
        { $set: { fcmTokens: normalized } }
    );
}

export async function removeFcmToken(uid: string, token: string): Promise<void> {
    await requireSelfOrAdmin(uid);
    await mongoDb.collection(USERS_COLLECTION).updateOne(
        { _id: uid },
        { $pull: { fcmTokens: token } }
    );
}

export async function updateNotificationPreferences(
    uid: string,
    preferences: NotificationPreferences
): Promise<void> {
    await requireSelfOrAdmin(uid);
    await mongoDb.collection(USERS_COLLECTION).updateOne(
        { _id: uid },
        { $set: { notificationPreferences: preferences, updatedAt: new Date().toISOString() } }
    );
}

export async function addUserInterest(uid: string, interest: UserInterest): Promise<void> {
    await requireSelfOrAdmin(uid);
    await mongoDb.collection(USERS_COLLECTION).updateOne(
        { _id: uid },
        { $addToSet: { interests: interest }, $set: { updatedAt: new Date().toISOString() } }
    );
}
