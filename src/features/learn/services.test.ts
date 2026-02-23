import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listCourses } from './services';
import * as firebaseFirestore from 'firebase/firestore';

// Mock Firebase modules
vi.mock('firebase/firestore', async () => {
    return {
        getFirestore: vi.fn(),
        collection: vi.fn(),
        query: vi.fn(),
        where: vi.fn(),
        orderBy: vi.fn(),
        getDocs: vi.fn(),
        limit: vi.fn(),
        doc: vi.fn(),
        getDoc: vi.fn(),
        setDoc: vi.fn(),
        updateDoc: vi.fn(),
        addDoc: vi.fn(),
        deleteDoc: vi.fn(),
        collectionGroup: vi.fn(),
        getCountFromServer: vi.fn(),
        serverTimestamp: vi.fn(),
        increment: vi.fn(),
        arrayUnion: vi.fn(),
    };
});

// Mock the initialized firebase app
vi.mock('@/lib/firebase', () => ({
    db: {},
}));

describe('Learn Services - listCourses', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should list courses with correct query parameters', async () => {
        const mockDocs = [
            { id: '1', data: () => ({ title: 'Course 1' }) },
            { id: '2', data: () => ({ title: 'Course 2' }) },
        ];

        const mockQuerySnapshot = {
            docs: mockDocs,
        };

        vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(mockQuerySnapshot as any);

        // Mock return values for query construction functions so we can check if they were called
        const mockCollection = { type: 'collection' };
        const mockWhere = { type: 'where' };
        const mockOrderBy = { type: 'orderBy' };
        const mockLimit = { type: 'limit' };

        vi.mocked(firebaseFirestore.collection).mockReturnValue(mockCollection as any);
        vi.mocked(firebaseFirestore.where).mockReturnValue(mockWhere as any);
        vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockOrderBy as any);
        vi.mocked(firebaseFirestore.limit).mockReturnValue(mockLimit as any);

        await listCourses();

        // Verify query construction
        expect(firebaseFirestore.collection).toHaveBeenCalledWith(expect.anything(), 'courses');
        expect(firebaseFirestore.where).toHaveBeenCalledWith('status', '==', 'approved');
        expect(firebaseFirestore.orderBy).toHaveBeenCalledWith('createdAt', 'desc');

        // Verify that limit is called
        expect(firebaseFirestore.limit).toHaveBeenCalledWith(100);

        // Verify that query was called with the components
        expect(firebaseFirestore.query).toHaveBeenCalledWith(
            mockCollection,
            mockWhere,
            mockOrderBy,
            mockLimit
        );
    });
});
