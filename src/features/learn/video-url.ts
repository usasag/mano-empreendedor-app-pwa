/**
 * Lesson video URL parsing, shared by the player and the lesson editor.
 *
 * These two must agree. When only the player knew how to read a URL, an
 * instructor could save a link the form accepted and the player then refused —
 * which is exactly what happened with YouTube *live* links: instructors copied
 * the address of the live broadcast (`youtube.com/live/ID`), the form took it,
 * and every student saw "URL do vídeo inválida". Validating with the same
 * function the player uses makes that mismatch impossible.
 */

/** Video file extensions the browser's <video> element can play directly. */
const DIRECT_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i;

export function isYouTubeUrl(url: string): boolean {
    return url.includes("youtube.com") || url.includes("youtu.be");
}

/**
 * Extract the YouTube video id from any address YouTube hands out:
 * - youtube.com/watch?v=ID
 * - youtu.be/ID
 * - youtube.com/embed/ID
 * - youtube.com/shorts/ID
 * - youtube.com/live/ID   ← what "Copiar link" gives during a live broadcast
 */
export function getYouTubeVideoId(url: string): string | null {
    const trimmed = url.trim();
    try {
        const parsed = new URL(trimmed);

        if (parsed.hostname.includes("youtube.com") && parsed.searchParams.has("v")) {
            return parsed.searchParams.get("v");
        }

        if (parsed.hostname === "youtu.be" || parsed.hostname === "www.youtu.be") {
            return parsed.pathname.slice(1).split("/")[0] || null;
        }

        if (parsed.hostname.includes("youtube.com")) {
            const parts = parsed.pathname.split("/").filter(Boolean);
            // A live recording plays through the normal embed once it ends, and
            // even while live, so /live/ is as usable as /embed/.
            if (["embed", "shorts", "live", "v"].includes(parts[0]) && parts[1]) {
                return parts[1];
            }
        }
    } catch {
        // Not a well-formed URL — fall through to the looser match below.
    }

    const match = trimmed.match(/(?:v=|\/(?:embed|shorts|live|v)\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
}

export type VideoUrlProblem =
    | "empty"
    | "not-a-url"
    | "youtube-unrecognised"
    | "not-a-video";

/**
 * Whether this URL will actually play, and if not, why.
 * `null` means the URL is fine.
 */
export function checkVideoUrl(url: string): VideoUrlProblem | null {
    const trimmed = url.trim();
    if (!trimmed) return "empty";

    if (isYouTubeUrl(trimmed)) {
        return getYouTubeVideoId(trimmed) ? null : "youtube-unrecognised";
    }

    let parsed: URL;
    try {
        parsed = new URL(trimmed);
    } catch {
        return "not-a-url";
    }
    if (!/^https?:$/.test(parsed.protocol)) return "not-a-url";

    // Anything else has to be a file the browser can play on its own.
    return DIRECT_VIDEO_EXT.test(parsed.pathname) ? null : "not-a-video";
}

/** Player-ready embed address, or null when the URL cannot be embedded. */
export function getYouTubeEmbedUrl(url: string, origin?: string): string | null {
    const id = getYouTubeVideoId(url);
    if (!id) return null;
    const originParam = origin ? `&origin=${encodeURIComponent(origin)}` : "";
    return `https://www.youtube.com/embed/${id}?enablejsapi=1${originParam}`;
}

/**
 * Guidance shown next to the field. Written for someone who is not going to
 * know what an "id" is — it names the button to press in YouTube.
 */
export const VIDEO_URL_HELP: Record<VideoUrlProblem, string> = {
    empty: "Cole o endereço do vídeo.",
    "not-a-url": "Isso não parece um endereço de site. Ele deve começar com https://",
    "youtube-unrecognised":
        "Não reconhecemos esse endereço do YouTube. Abra o vídeo no YouTube, clique em Compartilhar e depois em Copiar — ou clique com o botão direito sobre o vídeo e escolha \"Copiar URL do vídeo\".",
    "not-a-video":
        "Esse endereço não é de um vídeo. Use um link do YouTube ou o endereço direto de um arquivo de vídeo (.mp4, .webm).",
};
