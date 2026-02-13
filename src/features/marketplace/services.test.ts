import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { listStores } from './services';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';

// Mock dependencies
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => 'mock-collection-ref'),
  query: vi.fn(() => 'mock-query-ref'),
  where: vi.fn(() => 'mock-where-constraint'),
  orderBy: vi.fn(() => 'mock-orderby-constraint'),
  limit: vi.fn(() => 'mock-limit-constraint'),
  getDocs: vi.fn(),
  doc: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  getDoc: vi.fn(),
  serverTimestamp: vi.fn(),
  increment: vi.fn(),
}));

vi.mock('firebase/storage', () => ({
  ref: vi.fn(),
  uploadBytes: vi.fn(),
  getDownloadURL: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
  db: { type: 'mock-db' },
  storage: { type: 'mock-storage' },
}));

describe('Marketplace Services', () => {
  describe('listStores', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should fetch approved stores successfully', async () => {
      const mockStores = [
        { id: '1', name: 'Store 1', status: 'approved' },
        { id: '2', name: 'Store 2', status: 'approved' },
      ];

      const mockSnapshot = {
        docs: mockStores.map((store) => ({
          id: store.id,
          data: () => store,
        })),
      };

      (getDocs as Mock).mockResolvedValue(mockSnapshot);

      const result = await listStores(10);

      // Verify query construction components were called correctly
      expect(collection).toHaveBeenCalledWith(expect.anything(), 'stores');
      expect(where).toHaveBeenCalledWith('status', '==', 'approved');
      expect(orderBy).toHaveBeenCalledWith('createdAt', 'desc');
      expect(limit).toHaveBeenCalledWith(10);

      // Verify query was constructed with the results of the components
      expect(query).toHaveBeenCalledWith(
        'mock-collection-ref',
        'mock-where-constraint',
        'mock-orderby-constraint',
        'mock-limit-constraint'
      );

      // Verify execution
      expect(getDocs).toHaveBeenCalledWith('mock-query-ref');

      // Verify result transformation
      expect(result).toHaveLength(2);
      expect(result).toEqual(mockStores);
    });

    it('should handle empty results', async () => {
      const mockSnapshot = {
        docs: [],
      };

      (getDocs as Mock).mockResolvedValue(mockSnapshot);

      const result = await listStores(10);

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('should use default limit if not provided', async () => {
      const mockSnapshot = {
        docs: [],
      };
      (getDocs as Mock).mockResolvedValue(mockSnapshot);

      await listStores();

      expect(limit).toHaveBeenCalledWith(20);
    });
  });
});
