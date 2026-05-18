import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { getStoresByOwner } from './services';
import * as firestore from 'firebase/firestore';

vi.mock('firebase/firestore', () => ({
    getFirestore: vi.fn(),
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(), // Mock limit specifically to spy on it
    getDocs: vi.fn(),
    serverTimestamp: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
    db: {},
    storage: {},
}));

describe('getStoresByOwner', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should query stores with a limit to prevent unbounded queries', async () => {
        const mockGetDocs = firestore.getDocs as Mock;
        mockGetDocs.mockResolvedValue({
            docs: [],
        });

        await getStoresByOwner('owner123');

        // Verify query was constructed with limit
        expect(firestore.collection).toHaveBeenCalled();
        expect(firestore.where).toHaveBeenCalledWith("ownerId", "==", "owner123");
        expect(firestore.orderBy).toHaveBeenCalledWith("createdAt", "desc");
        expect(firestore.limit).toHaveBeenCalledWith(100);
    });
});
