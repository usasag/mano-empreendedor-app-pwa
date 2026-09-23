import { NextRequest, NextResponse } from "next/server";
import { deleteR2Object, userKeyPrefix } from "@/lib/storage/r2-server";
import { extractR2Key } from "@/lib/storage/r2";
import { getCurrentUser } from "@/lib/auth/server";
import { createLogger } from "@/lib/logger";

const log = createLogger("r2-delete");

export async function POST(request: NextRequest) {
    // This route was previously unauthenticated — any anonymous caller could
    // delete arbitrary objects from the bucket.
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { key } = body as { key?: string };

        if (!key) {
            return NextResponse.json({ error: "key é obrigatório" }, { status: 400 });
        }

        // Uploads are namespaced under the uploader's uid (see buildObjectKey);
        // without this check any signed-in member could delete every image in
        // the bucket just by passing its key. Objects stored before that
        // namespacing have no owner in the key, so only admins may remove them
        // here — server-side deletes (deleteR2Object in the services) still
        // clean those up as part of deleting the record that owns them.
        const normalizedKey = extractR2Key(key) || key;
        if (
            user.role !== "administrador" &&
            !normalizedKey.startsWith(userKeyPrefix(user.uid))
        ) {
            log.warn(`Rejected R2 delete: uid=${user.uid} key=${normalizedKey}`);
            return NextResponse.json({ error: "forbidden" }, { status: 403 });
        }

        await deleteR2Object(normalizedKey);
        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        log.error("Error deleting R2 object:", error);
        const message = error instanceof Error ? error.message : "Failed to delete object";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
