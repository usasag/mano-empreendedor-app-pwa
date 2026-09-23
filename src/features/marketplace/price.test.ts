import { describe, it, expect } from "vitest";
import type { CartItem } from "@/types/store";
import {
    formatProductPrice,
    hasPriceOnRequest,
    isPriceOnRequest,
    lineTotal,
} from "./price";
import { generateWhatsAppMessage } from "@/features/cart/utils";

const quoted = { price: 0, priceOnRequest: true };
const priced = { price: 150 };

describe("formatProductPrice", () => {
    it("never prints a to-be-agreed item as money", () => {
        expect(formatProductPrice(quoted)).toBe("A combinar");
        expect(formatProductPrice(quoted, "en-US")).toBe("Price on request");
        // The trap this exists to avoid: R$ 0,00 reads as "free".
        expect(formatProductPrice(quoted)).not.toContain("0,00");
    });

    it("formats an ordinary price as currency", () => {
        expect(formatProductPrice(priced)).toContain("150");
        expect(formatProductPrice({ price: 0 })).toContain("0");
    });
});

describe("lineTotal", () => {
    it("leaves a to-be-agreed item out of the sum", () => {
        expect(lineTotal(quoted, 3)).toBe(0);
    });

    it("multiplies an ordinary price by the quantity", () => {
        expect(lineTotal(priced, 3)).toBe(450);
    });
});

describe("hasPriceOnRequest", () => {
    it("spots a single quoted line among priced ones", () => {
        expect(hasPriceOnRequest([{ product: priced }, { product: quoted }])).toBe(true);
        expect(hasPriceOnRequest([{ product: priced }])).toBe(false);
    });
});

describe("isPriceOnRequest", () => {
    it("treats an absent flag as an ordinary price", () => {
        expect(isPriceOnRequest({ price: 10 })).toBe(false);
        expect(isPriceOnRequest({ price: 0 })).toBe(false);
    });
});

describe("generateWhatsAppMessage", () => {
    const item = (product: object, quantity: number) =>
        ({ product, quantity } as unknown as CartItem);

    it("lists a to-be-agreed item and keeps it out of the total", () => {
        const message = generateWhatsAppMessage(
            "Arquitetura Boa Vista",
            [
                item({ title: "Projeto residencial", ...quoted }, 1),
                item({ title: "Prancheta", ...priced }, 2),
            ],
            "Maria"
        );

        expect(message).toContain("1x Projeto residencial - A combinar");
        // 2 x 150, with nothing added for the quoted line.
        expect(message).toContain("300");
        expect(message).toContain("cujo valor combinamos por aqui");
    });

    it("says nothing about agreed prices when every item has one", () => {
        const message = generateWhatsAppMessage("Loja", [item({ title: "Bolo", ...priced }, 1)], "João");
        expect(message).not.toContain("A combinar");
    });
});
