import { describe, it, expect } from "vitest";
import { parseFirebaseStorageUrl, resolveStorageObjectPath } from "./storagePaths";

describe("parseFirebaseStorageUrl", () => {
    it("extracts object path from a Firebase Storage download URL", () => {
        const url =
            "https://firebasestorage.googleapis.com/v0/b/my-bucket/o/desapega%2F123_photo.jpg?alt=media&token=abc";
        expect(parseFirebaseStorageUrl(url)).toBe("desapega/123_photo.jpg");
    });

    it("returns null for non-Firebase URLs", () => {
        expect(parseFirebaseStorageUrl("https://example.com/image.jpg")).toBeNull();
    });

    it("returns null for empty input", () => {
        expect(parseFirebaseStorageUrl("")).toBeNull();
    });
});

describe("resolveStorageObjectPath", () => {
    it("returns raw storage paths unchanged", () => {
        expect(resolveStorageObjectPath("products/store1/photo.jpg")).toBe("products/store1/photo.jpg");
    });

    it("parses download URLs", () => {
        const url =
            "https://firebasestorage.googleapis.com/v0/b/bucket/o/products%2Fstore1%2Fphoto.jpg?alt=media";
        expect(resolveStorageObjectPath(url)).toBe("products/store1/photo.jpg");
    });
});
