import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";

const {
    findOne,
    find,
    insertOne,
    updateOne,
    deleteOne,
    count,
    getUser,
    setCustomUserClaims,
    requireUser,
    requireAdmin,
    getStoreCountByOwner,
} = vi.hoisted(() => ({
    findOne: vi.fn(),
    find: vi.fn(),
    insertOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
    count: vi.fn(),
    getUser: vi.fn(),
    setCustomUserClaims: vi.fn(),
    requireUser: vi.fn(),
    requireAdmin: vi.fn(),
    getStoreCountByOwner: vi.fn(),
}));

vi.mock("@/lib/mongodb", () => ({
    mongoDb: {
        collection: () => ({
            findOne,
            find,
            insertOne,
            updateOne,
            deleteOne,
            count,
        }),
    },
}));

vi.mock("@/lib/firebase-admin", () => ({
    getAdminAuth: async () => ({
        getUser,
        setCustomUserClaims,
    }),
}));

vi.mock("@/lib/auth/server", () => ({
    requireUser,
    requireAdmin,
}));

vi.mock("@/features/marketplace/services", () => ({
    getStoreCountByOwner,
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    }),
}));

import {
    createUserProfile,
    getUserProfile,
    updateUserProfile,
    setUserRole,
    listUsers,
    addFcmToken,
    removeFcmToken,
    updateNotificationPreferences,
    addUserInterest,
} from "./services";

const MEMBER = { uid: "u1", email: "u1@example.com", role: "membro" as const };
const ADMIN = { uid: "admin", email: "admin@example.com", role: "administrador" as const };

function makeDoc(overrides: Record<string, unknown> = {}) {
    return {
        _id: "u1",
        uid: "u1",
        email: "u1@example.com",
        displayName: "User One",
        role: "membro",
        createdAt: "2024-01-01T00:00:00.000Z",
        updatedAt: "2024-01-02T00:00:00.000Z",
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    // sensible defaults
    getUser.mockResolvedValue({ customClaims: {} });
    setCustomUserClaims.mockResolvedValue(undefined);
    getStoreCountByOwner.mockResolvedValue(0);
    updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    insertOne.mockResolvedValue("u1");
    find.mockResolvedValue([]);
    count.mockResolvedValue(0);
});

describe("setUserRole", () => {
    it("rejects and does NOT write when requireAdmin throws FORBIDDEN", async () => {
        requireAdmin.mockRejectedValue(new Error("FORBIDDEN"));

        await expect(setUserRole("u1", "vendedor")).rejects.toThrow("FORBIDDEN");

        expect(requireAdmin).toHaveBeenCalledTimes(1);
        expect(updateOne).not.toHaveBeenCalled();
        expect(setCustomUserClaims).not.toHaveBeenCalled();
    });

    it("updates mongo and sets the role claim when caller is admin", async () => {
        requireAdmin.mockResolvedValue(ADMIN);

        await setUserRole("u1", "vendedor");

        expect(requireAdmin).toHaveBeenCalledTimes(1);
        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: "u1" });
        expect((update.$set as Record<string, unknown>).role).toBe("vendedor");
        expect(setCustomUserClaims).toHaveBeenCalledWith("u1", { role: "vendedor" });
    });
});

describe("updateUserProfile", () => {
    it("allows a member to update their own profile", async () => {
        requireUser.mockResolvedValue(MEMBER);

        await updateUserProfile("u1", { displayName: "New Name" });

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: "u1" });
        expect((update.$set as Record<string, unknown>).displayName).toBe("New Name");
    });

    it("rejects a member updating another user's profile (FORBIDDEN) and does NOT write", async () => {
        requireUser.mockResolvedValue(MEMBER);

        await expect(
            updateUserProfile("someoneElse", { displayName: "Hacked" })
        ).rejects.toThrow("FORBIDDEN");

        expect(updateOne).not.toHaveBeenCalled();
    });

    it("STRIPS role from the update when the caller is a non-admin", async () => {
        requireUser.mockResolvedValue(MEMBER);

        await updateUserProfile("u1", {
            displayName: "New Name",
            role: "administrador",
        } as never);

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [, update] = (updateOne as Mock).mock.calls[0];
        const set = update.$set as Record<string, unknown>;
        expect(set).not.toHaveProperty("role");
        expect(set.displayName).toBe("New Name");
        // No claim sync since role did not change
        expect(setCustomUserClaims).not.toHaveBeenCalled();
    });

    it("KEEPS role and syncs claim when the caller is an admin", async () => {
        requireUser.mockResolvedValue(ADMIN);

        await updateUserProfile("u1", { role: "vendedor" } as never);

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [, update] = (updateOne as Mock).mock.calls[0];
        const set = update.$set as Record<string, unknown>;
        expect(set.role).toBe("vendedor");
        expect(setCustomUserClaims).toHaveBeenCalledWith("u1", { role: "vendedor" });
    });

    it("never persists uid/_id/storesCount/createdAt", async () => {
        requireUser.mockResolvedValue(MEMBER);

        await updateUserProfile("u1", {
            displayName: "X",
            uid: "evil",
            _id: "evil",
            storesCount: 99,
            createdAt: new Date(),
        } as never);

        const [, update] = (updateOne as Mock).mock.calls[0];
        const set = update.$set as Record<string, unknown>;
        expect(set).not.toHaveProperty("uid");
        expect(set).not.toHaveProperty("_id");
        expect(set).not.toHaveProperty("storesCount");
        expect(set).not.toHaveProperty("createdAt");
    });
});

describe("listUsers", () => {
    it("rejects when requireAdmin throws", async () => {
        requireAdmin.mockRejectedValue(new Error("FORBIDDEN"));

        await expect(listUsers()).rejects.toThrow("FORBIDDEN");
        expect(find).not.toHaveBeenCalled();
    });

    it("returns mapped users when caller is admin", async () => {
        requireAdmin.mockResolvedValue(ADMIN);
        find.mockResolvedValue([
            makeDoc({ _id: "a", uid: "a" }),
            makeDoc({ _id: "b", uid: "b" }),
        ]);

        const result = await listUsers();

        expect(find).toHaveBeenCalledTimes(1);
        expect(result).toHaveLength(2);
        expect(result[0].uid).toBe("a");
        expect(result[1].uid).toBe("b");
        expect(result[0].createdAt).toBeInstanceOf(Date);
        expect(result[0].updatedAt).toBeInstanceOf(Date);
    });
});

describe("self-only mutations", () => {
    const selfCases: Array<{
        name: string;
        run: (uid: string) => Promise<void>;
    }> = [
        { name: "addFcmToken", run: (uid) => addFcmToken(uid, "tok") },
        { name: "removeFcmToken", run: (uid) => removeFcmToken(uid, "tok") },
        {
            name: "updateNotificationPreferences",
            run: (uid) =>
                updateNotificationPreferences(uid, {} as never),
        },
        { name: "addUserInterest", run: (uid) => addUserInterest(uid, "vendedor" as never) },
    ];

    for (const c of selfCases) {
        it(`${c.name}: allowed for self (uid matches caller)`, async () => {
            requireUser.mockResolvedValue(MEMBER);
            findOne.mockResolvedValue(makeDoc({ fcmTokens: [] }));

            await c.run("u1");

            expect(updateOne).toHaveBeenCalledTimes(1);
            const [filter] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: "u1" });
        });

        it(`${c.name}: rejected (FORBIDDEN) for a different non-admin uid, no write`, async () => {
            requireUser.mockResolvedValue(MEMBER);
            findOne.mockResolvedValue(makeDoc({ _id: "other", fcmTokens: [] }));

            await expect(c.run("other")).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
        });
    }

    it("addFcmToken: dedupes and caps tokens at maxTokens", async () => {
        requireUser.mockResolvedValue(MEMBER);
        findOne.mockResolvedValue(makeDoc({ fcmTokens: ["a", "b", "c"] }));

        await addFcmToken("u1", "new", 3);

        const [, update] = (updateOne as Mock).mock.calls[0];
        const tokens = (update.$set as Record<string, unknown>).fcmTokens as string[];
        expect(tokens).toEqual(["new", "a", "b"]);
        expect(tokens).toHaveLength(3);
    });

    it("addFcmToken: no-op write when user doc is missing", async () => {
        requireUser.mockResolvedValue(MEMBER);
        findOne.mockResolvedValue(null);

        await addFcmToken("u1", "tok");

        expect(updateOne).not.toHaveBeenCalled();
    });
});

describe("getUserProfile (self-or-admin)", () => {
    it("returns a mapped profile when the doc exists (maps _id->uid, ISO->Date)", async () => {
        requireUser.mockResolvedValue(MEMBER);
        findOne.mockResolvedValue(makeDoc());
        getStoreCountByOwner.mockResolvedValue(2);

        const profile = await getUserProfile("u1");

        expect(profile).not.toBeNull();
        expect(profile!.uid).toBe("u1");
        expect(profile!.displayName).toBe("User One");
        expect(profile!.storesCount).toBe(2);
        expect(profile!.createdAt).toBeInstanceOf(Date);
        expect(profile!.updatedAt).toBeInstanceOf(Date);
        expect(profile!.createdAt.toISOString()).toBe("2024-01-01T00:00:00.000Z");
        expect(requireUser).toHaveBeenCalled();
    });

    it("refuses to hand another member's profile — it carries e-mail, phone and city", async () => {
        requireUser.mockResolvedValue(MEMBER);
        findOne.mockResolvedValue(makeDoc({ _id: "u2" }));

        await expect(getUserProfile("u2")).rejects.toThrow("FORBIDDEN");
        expect(findOne).not.toHaveBeenCalled();
    });

    it("lets an administrator read any profile", async () => {
        requireUser.mockResolvedValue(ADMIN);
        findOne.mockResolvedValue(makeDoc());
        getStoreCountByOwner.mockResolvedValue(0);

        expect((await getUserProfile("u1"))!.uid).toBe("u1");
    });

    it("returns null when the doc is missing", async () => {
        requireUser.mockResolvedValue(MEMBER);
        findOne.mockResolvedValue(null);

        const profile = await getUserProfile("u1");

        expect(profile).toBeNull();
    });
});

describe("setUserRole (capability preservation)", () => {
    it("keeps the seller menu by carrying the old role into interests", async () => {
        // Role is a single slot: promoting a seller to organiser would otherwise
        // silently remove "Minhas Lojas" from their sidebar.
        requireAdmin.mockResolvedValue(ADMIN);
        findOne.mockResolvedValue(makeDoc({ role: "vendedor", interests: [] }));
        getUser.mockResolvedValue({ customClaims: {} });

        await setUserRole("u1", "organizador");

        const [, update] = updateOne.mock.calls[0];
        expect(update.$set.role).toBe("organizador");
        expect(update.$set.interests).toEqual(["vendedor"]);
    });

    it("does not duplicate an interest the user already has", async () => {
        requireAdmin.mockResolvedValue(ADMIN);
        findOne.mockResolvedValue(makeDoc({ role: "vendedor", interests: ["vendedor"] }));
        getUser.mockResolvedValue({ customClaims: {} });

        await setUserRole("u1", "organizador");

        const [, update] = updateOne.mock.calls[0];
        expect(update.$set.interests).toBeUndefined();
    });
});

describe("createUserProfile (privilege escalation)", () => {
    beforeEach(() => {
        getUser.mockResolvedValue({ customClaims: {} });
        setCustomUserClaims.mockResolvedValue(undefined);
        insertOne.mockResolvedValue("u1");
        getStoreCountByOwner.mockResolvedValue(0);
    });

    it("ignores a caller-supplied role and creates a plain member", async () => {
        requireUser.mockResolvedValue(MEMBER);

        // Every export of this "use server" module is a callable endpoint, so a
        // client can send fields the sign-up form never offers. Accepting
        // `role` here let anyone register as an administrator — and
        // syncRoleClaim then wrote it into the Firebase custom claim that
        // requireAdmin() trusts.
        const profile = await createUserProfile("u1", {
            email: "u1@example.com",
            displayName: "User One",
            role: "administrador",
        } as never);

        expect(profile.role).toBe("membro");
        expect(insertOne).toHaveBeenCalledWith(
            expect.objectContaining({ _id: "u1", role: "membro" })
        );
        expect(setCustomUserClaims).toHaveBeenCalledWith("u1", { role: "membro" });
    });

    it("ignores a caller-supplied CDU admin e-mail and judges the verified one", async () => {
        // isCduAdmin also matches on e-mail, so passing the CDU address as your
        // own was a second route to "administrador" past the dropped `role`.
        requireUser.mockResolvedValue(MEMBER);

        const profile = await createUserProfile("u1", {
            email: "ti.profamilia@casadauniao.org.br",
            displayName: "Impostor",
        });

        expect(profile.role).toBe("membro");
        expect(setCustomUserClaims).toHaveBeenCalledWith("u1", { role: "membro" });
    });

    it("refuses to create a profile for somebody else's uid", async () => {
        requireUser.mockResolvedValue(MEMBER);

        await expect(
            createUserProfile("someone-else", { email: "x@example.com" })
        ).rejects.toThrow("FORBIDDEN");
        expect(insertOne).not.toHaveBeenCalled();
    });
});
