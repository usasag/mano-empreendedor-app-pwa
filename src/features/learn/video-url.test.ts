import { describe, it, expect } from "vitest";
import { getYouTubeVideoId, checkVideoUrl, getYouTubeEmbedUrl } from "./video-url";

describe("getYouTubeVideoId", () => {
    it("reads every address YouTube hands out", () => {
        const id = "dQw4w9WgXcQ";
        expect(getYouTubeVideoId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
        expect(getYouTubeVideoId(`https://youtu.be/${id}`)).toBe(id);
        expect(getYouTubeVideoId(`https://www.youtube.com/embed/${id}`)).toBe(id);
        expect(getYouTubeVideoId(`https://www.youtube.com/shorts/${id}`)).toBe(id);
        expect(getYouTubeVideoId(`https://www.youtube.com/watch?v=${id}&t=30s`)).toBe(id);
    });

    it("reads a live broadcast address", () => {
        // The incident: instructors copied the live URL, the form accepted it,
        // and the player then showed "URL do vídeo inválida" to every student.
        expect(getYouTubeVideoId("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
        expect(getYouTubeVideoId("https://youtube.com/live/dQw4w9WgXcQ?feature=share")).toBe("dQw4w9WgXcQ");
    });

    it("tolerates surrounding whitespace from a paste", () => {
        expect(getYouTubeVideoId("  https://youtu.be/dQw4w9WgXcQ  ")).toBe("dQw4w9WgXcQ");
    });

    it("returns null for a YouTube page that is not a video", () => {
        expect(getYouTubeVideoId("https://www.youtube.com/@algumcanal")).toBeNull();
        expect(getYouTubeVideoId("https://www.youtube.com/")).toBeNull();
    });
});

describe("checkVideoUrl", () => {
    it("accepts YouTube links, including live ones", () => {
        expect(checkVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
        expect(checkVideoUrl("https://www.youtube.com/live/dQw4w9WgXcQ")).toBeNull();
    });

    it("rejects a YouTube address with no video in it", () => {
        expect(checkVideoUrl("https://www.youtube.com/@algumcanal")).toBe("youtube-unrecognised");
    });

    it("accepts a direct video file", () => {
        expect(checkVideoUrl("https://exemplo.com/aula.mp4")).toBeNull();
        expect(checkVideoUrl("https://exemplo.com/aula.webm?v=2")).toBeNull();
    });

    it("rejects a page that is not a video file", () => {
        expect(checkVideoUrl("https://exemplo.com/aula")).toBe("not-a-video");
    });

    it("rejects text that is not an address at all", () => {
        expect(checkVideoUrl("minha aula sobre vendas")).toBe("not-a-url");
        expect(checkVideoUrl("")).toBe("empty");
    });
});

describe("getYouTubeEmbedUrl", () => {
    it("builds a playable embed from a live link", () => {
        expect(getYouTubeEmbedUrl("https://www.youtube.com/live/dQw4w9WgXcQ"))
            .toBe("https://www.youtube.com/embed/dQw4w9WgXcQ?enablejsapi=1");
    });

    it("returns null when there is no video to embed", () => {
        expect(getYouTubeEmbedUrl("https://www.youtube.com/@algumcanal")).toBeNull();
    });
});
