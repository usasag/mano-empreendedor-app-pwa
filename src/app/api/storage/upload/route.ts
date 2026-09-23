import { NextRequest, NextResponse } from "next/server";
import { buildObjectKey, putR2Object } from "@/lib/storage/r2-server";
import { getCurrentUser } from "@/lib/auth/server";
import { createLogger } from "@/lib/logger";

const log = createLogger("r2-upload");

// Images are compressed client-side before upload; this is an abuse guard.
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
    // Uploads were previously unauthenticated (anyone could mint presigned PUT
    // URLs and fill the bucket).
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }

    try {
        const form = await request.formData();
        const file = form.get("file");
        const folder = (form.get("folder") as string) || "uploads";

        if (!(file instanceof File)) {
            return NextResponse.json({ error: "file é obrigatório" }, { status: 400 });
        }

        if (file.size > MAX_UPLOAD_BYTES) {
            return NextResponse.json(
                { error: "Arquivo excede o limite de 10 MB" },
                { status: 413 }
            );
        }

        const key = buildObjectKey(file.name, folder, user.uid);
        const result = await putR2Object(
            key,
            await file.arrayBuffer(),
            file.type || "application/octet-stream"
        );

        return NextResponse.json(result);
    } catch (error: unknown) {
        log.error("Error uploading to R2:", error);
        const message = error instanceof Error ? error.message : "Failed to upload file";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
