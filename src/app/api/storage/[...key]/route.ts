import { NextRequest, NextResponse } from "next/server";
import { getR2Object } from "@/lib/storage/r2-server";
import { createLogger } from "@/lib/logger";

const log = createLogger("r2-serve");

/**
 * Serve an uploaded object out of R2.
 *
 * Object keys embed a UUID and are never reused, so responses are immutable and
 * can be cached at the edge indefinitely — after the first hit this costs no
 * further Worker invocations. Point NEXT_PUBLIC_R2_PUBLIC_URL at an R2 custom
 * domain to bypass the Worker completely.
 */
export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ key: string[] }> }
) {
    const { key: segments } = await params;
    const key = segments.map(decodeURIComponent).join("/");

    if (!key) {
        return NextResponse.json({ error: "key é obrigatório" }, { status: 400 });
    }

    try {
        const object = await getR2Object(key);
        if (!object) {
            return NextResponse.json({ error: "não encontrado" }, { status: 404 });
        }

        const headers = new Headers();
        headers.set(
            "Content-Type",
            object.httpMetadata?.contentType || "application/octet-stream"
        );
        headers.set("Cache-Control", "public, max-age=31536000, immutable");
        headers.set("ETag", object.httpEtag);

        return new Response(object.body, { headers });
    } catch (error: unknown) {
        log.error(`Error serving R2 object ${key}:`, error);
        return NextResponse.json({ error: "Failed to read object" }, { status: 500 });
    }
}
