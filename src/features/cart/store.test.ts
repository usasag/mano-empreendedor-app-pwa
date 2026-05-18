import { describe, it, expect } from 'vitest';
import { generateWhatsAppMessage } from './utils';
import { CartItem } from '@/types/store';

describe('generateWhatsAppMessage', () => {
    const mockStoreName = 'Loja de Teste';
    const mockBuyerName = 'Fulano de Tal';

    const createMockItem = (id: string, title: string, price: number, quantity: number): CartItem => ({
        product: {
            id,
            storeId: 'store-1',
            storeName: mockStoreName,
            region: '1ª Região',
            title,
            description: 'Descrição do produto',
            price,
            images: [],
            tags: [],
            is_featured: false,
            status: 'approved',
            rating_avg: 0,
            rating_count: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        quantity,
    });

    const normalizeSpaces = (str: string) => str.replace(/\u00a0/g, ' ');

    it('should generate a message for a single item with quantity 1', () => {
        const items = [
            createMockItem('p1', 'Produto 1', 50.00, 1)
        ];

        const message = normalizeSpaces(generateWhatsAppMessage(mockStoreName, items, mockBuyerName));

        expect(message).toContain(`Olá! Sou *${mockBuyerName}*`);
        expect(message).toContain(`gostaria de fazer um pedido na *${mockStoreName}*`);
        expect(message).toContain('1x Produto 1 - R$ 50,00');
        expect(message).not.toContain('subtotal');
        expect(message).toContain('*TOTAL: R$ 50,00*');
    });

    it('should generate a message for a single item with quantity > 1 showing subtotal', () => {
        const items = [
            createMockItem('p1', 'Produto 1', 50.00, 2)
        ];

        const message = normalizeSpaces(generateWhatsAppMessage(mockStoreName, items, mockBuyerName));

        expect(message).toContain('2x Produto 1 - R$ 50,00 (subtotal: R$ 100,00)');
        expect(message).toContain('*TOTAL: R$ 100,00*');
    });

    it('should generate a message for multiple items', () => {
        const items = [
            createMockItem('p1', 'Produto 1', 50.00, 2),
            createMockItem('p2', 'Produto 2', 30.00, 1)
        ];

        const message = normalizeSpaces(generateWhatsAppMessage(mockStoreName, items, mockBuyerName));

        expect(message).toContain('2x Produto 1 - R$ 50,00 (subtotal: R$ 100,00)');
        expect(message).toContain('1x Produto 2 - R$ 30,00');
        expect(message).not.toContain('1x Produto 2 - R$ 30,00 (subtotal');
        expect(message).toContain('*TOTAL: R$ 130,00*');
    });

    it('should handle empty cart gracefully', () => {
        const items: CartItem[] = [];

        const message = normalizeSpaces(generateWhatsAppMessage(mockStoreName, items, mockBuyerName));

        expect(message).toContain(`Olá! Sou *${mockBuyerName}*`);
        expect(message).toContain('*TOTAL: R$ 0,00*');
    });

    it('should match the expected format exactly', () => {
        const items = [
            createMockItem('p1', 'Produto 1', 10.50, 2)
        ];

        const message = normalizeSpaces(generateWhatsAppMessage(mockStoreName, items, mockBuyerName));

        const expectedStart = `Olá! Sou *${mockBuyerName}* e gostaria de fazer um pedido na *${mockStoreName}*:\n\n`;
        const expectedPedido = `--- PEDIDO ---\n`;
        const expectedItem = `2x Produto 1 - R$ 10,50 (subtotal: R$ 21,00)\n`;
        const expectedTotal = `\n*TOTAL: R$ 21,00*\n`;
        const expectedFooter = `\n--- Enviado via Mercado Pró-Familia ---`;

        expect(message).toContain(expectedStart);
        expect(message).toContain(expectedPedido);
        expect(message).toContain(expectedItem);
        expect(message).toContain(expectedTotal);
        expect(message).toContain(expectedFooter);
    });
});
