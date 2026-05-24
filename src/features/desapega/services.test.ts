import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { createDesapegaItem, updateDesapegaItem } from './services';
import type { UDVRegion, DesapegaItemStatus, DesapegaItemCondition } from '@/types';
import * as firestore from 'firebase/firestore';
import * as storage from 'firebase/storage';

vi.mock('firebase/firestore', () => ({
    getFirestore: vi.fn(),
    collection: vi.fn(),
    doc: vi.fn(),
    addDoc: vi.fn(),
    updateDoc: vi.fn(),
    getDoc: vi.fn(),
    serverTimestamp: vi.fn(() => ({})),
}));

vi.mock('firebase/storage', () => ({
    getStorage: vi.fn(),
    ref: vi.fn(),
    uploadBytes: vi.fn(),
    getDownloadURL: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
    db: {},
    storage: {},
}));

vi.mock('@/lib/logger', () => ({
    createLogger: () => ({
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    }),
}));

vi.mock('@/lib/images/compress', () => ({
    compressImageFile: vi.fn((file) => Promise.resolve(file)),
}));

describe('Desapega Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('createDesapegaItem', () => {
        it('should upload images in parallel (after optimization)', async () => {
            const mockFile = new File([''], 'test.png', { type: 'image/png' });
            const mockImages = [mockFile, mockFile];

            (storage.uploadBytes as Mock).mockResolvedValue({});
            (storage.getDownloadURL as Mock).mockResolvedValue('http://example.com/image.png');
            (firestore.addDoc as Mock).mockResolvedValue({ id: 'item123' });

            const data = {
                title: 'Test Item',
                description: 'Test Description',
                price: 100,
                sellerId: 'user123',
                sellerName: 'User',
                sellerPhone: '11999999999',
                category: 'Test',
                region: 'CENTRO-OESTE' as UDVRegion,
                state: 'MS',
                stateName: 'Mato Grosso do Sul',
                city: 'Campo Grande',
                status: 'available' as DesapegaItemStatus,
                condition: 'novo' as DesapegaItemCondition,
                images: [] as string[],
            };

            const result = await createDesapegaItem(data, mockImages);

            expect(result.id).toBe('item123');
            expect(result.images).toHaveLength(2);
            expect(storage.uploadBytes).toHaveBeenCalledTimes(2);
            expect(storage.getDownloadURL).toHaveBeenCalledTimes(2);
            expect(firestore.addDoc).toHaveBeenCalled();
        });
    });

    describe('updateDesapegaItem', () => {
        it('should upload new images when provided', async () => {
            const mockFile = new File([''], 'new.png', { type: 'image/png' });
            const mockNewImages = [mockFile];

            (firestore.getDoc as Mock).mockResolvedValue({
                exists: () => true,
                data: () => ({ images: ['old.png'] }),
                id: 'item123'
            });
            (storage.uploadBytes as Mock).mockResolvedValue({});
            (storage.getDownloadURL as Mock).mockResolvedValue('http://example.com/new.png');
            (firestore.updateDoc as Mock).mockResolvedValue({});

            await updateDesapegaItem('item123', { title: 'New Title' }, mockNewImages);

            expect(storage.uploadBytes).toHaveBeenCalledTimes(1);
            expect(firestore.updateDoc).toHaveBeenCalledWith(
                undefined, // docRef mock
                expect.objectContaining({
                    title: 'New Title',
                    images: ['old.png', 'http://example.com/new.png']
                })
            );
        });
    });
});
