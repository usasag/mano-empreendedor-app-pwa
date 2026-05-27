import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

const DRIVE_FILE_ID_REGEX = /\/file\/d\/([a-zA-Z0-9_-]+)/;
const DRIVE_OPEN_ID_REGEX = /[?&]id=([a-zA-Z0-9_-]+)/;

function extractGoogleDriveFileId(url: string): string | null {
    const fileMatch = url.match(DRIVE_FILE_ID_REGEX);
    if (fileMatch?.[1]) return fileMatch[1];

    const openMatch = url.match(DRIVE_OPEN_ID_REGEX);
    if (openMatch?.[1]) return openMatch[1];

    return null;
}

function sanitizeFileName(name: string): string {
    return name
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 120) || "recurso";
}

function extensionFromResourceType(type?: string): string {
    const normalized = (type || "").trim().toLowerCase();
    if (!normalized) return "bin";
    if (normalized === "xls") return "xlsx";
    if (normalized === "doc") return "docx";
    if (normalized === "ppt") return "pptx";
    return normalized;
}

function ensureFileNameExtension(fileName: string, extension: string): string {
    const safeExtension = extension.replace(/^\.+/, "");
    if (!safeExtension) return fileName;
    const lower = fileName.toLowerCase();
    const suffix = `.${safeExtension.toLowerCase()}`;
    if (lower.endsWith(suffix)) return fileName;
    return `${fileName}.${safeExtension}`;
}

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ resourceId: string }> }
) {
    const { resourceId } = await context.params;
    
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) {
        return NextResponse.json({ error: "Configuração do Firebase ausente" }, { status: 500 });
    }

    const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/resources/${resourceId}`;
    let resource: { id: string; url: string; type?: string; title?: string } | null = null;

    try {
        const firestoreRes = await fetch(docUrl);
        if (firestoreRes.ok) {
            const data = await firestoreRes.json();
            const fields = data.fields || {};
            resource = {
                id: resourceId,
                url: fields.url?.stringValue || "",
                title: fields.title?.stringValue || "",
                type: fields.type?.stringValue || "",
            };
        }
    } catch (err) {
        console.error("Erro ao buscar recurso no Firestore REST API:", err);
    }

    if (!resource?.url) {
        return NextResponse.json({ error: "Recurso não encontrado" }, { status: 404 });
    }

    const driveId = extractGoogleDriveFileId(resource.url);
    if (!driveId) {
        return NextResponse.json(
            { error: "URL não suportada. Informe um link público do Google Drive." },
            { status: 400 }
        );
    }

    const downloadUrl = `https://drive.google.com/uc?export=download&id=${driveId}&confirm=t`;
    const upstream = await fetch(downloadUrl, {
        method: "GET",
        redirect: "follow",
    });

    if (!upstream.ok || !upstream.body) {
        return NextResponse.json(
            { error: "Falha ao obter arquivo do Google Drive." },
            { status: 502 }
        );
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const extFromType = extensionFromResourceType(resource.type);
    const baseName = sanitizeFileName(resource.title || "recurso");
    const requestedName = request.nextUrl.searchParams.get("name");
    const fileName = ensureFileNameExtension(
        sanitizeFileName(requestedName || baseName),
        extFromType
    );

    return new NextResponse(upstream.body, {
        status: 200,
        headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename=\"${fileName}\"`,
            "Cache-Control": "no-store, max-age=0",
        },
    });
}
