import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { listPlatforms, getPlatform, createPlatform, updatePlatform, deletePlatform } from './services';
import { requireAdmin } from '@/lib/auth/server';
import type { Platform } from '@/types/platform';

const find = vi.fn();
const findOne = vi.fn();
const insertOne = vi.fn();
const updateOne = vi.fn();
const deleteOne = vi.fn();

vi.mock('@/lib/mongodb', () => ({
    mongoDb: {
        collection: () => ({ find, findOne, insertOne, updateOne, deleteOne, count: vi.fn(), updateMany: vi.fn() }),
    },
}));

vi.mock('@/lib/auth/server', () => ({
    requireAdmin: vi.fn(async () => ({ uid: 'admin', role: 'administrador' })),
}));

const base: Omit<Platform, 'id' | 'createdAt' | 'updatedAt'> = {
    name: 'Sebrae',
    description: 'Apoio',
    url: 'https://sebrae.com.br',
    category: 'formalizacao',
    order: 1,
};

describe('Platforms Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (vi.mocked(requireAdmin) as unknown as Mock).mockResolvedValue({ uid: 'admin', role: 'administrador' });
    });

    describe('listPlatforms', () => {
        it('maps _id to id (no _id leak)', async () => {
            find.mockResolvedValue([{ _id: 'p1', ...base, createdAt: 'a', updatedAt: 'b' }]);
            const result = await listPlatforms();
            expect(result[0].id).toBe('p1');
            expect(result[0].name).toBe('Sebrae');
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
        });
    });

    describe('getPlatform', () => {
        it('returns a mapped platform when found', async () => {
            findOne.mockResolvedValue({ _id: 'p1', ...base, createdAt: 'a', updatedAt: 'b' });
            expect((await getPlatform('p1'))?.id).toBe('p1');
        });
        it('returns null when missing', async () => {
            findOne.mockResolvedValue(null);
            expect(await getPlatform('nope')).toBeNull();
        });
    });

    describe('createPlatform (admin-only)', () => {
        it('rejects and does not insert when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(createPlatform(base)).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
        });
        it('inserts with _id + timestamps and returns the id when admin', async () => {
            const id = await createPlatform(base);
            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.name).toBe('Sebrae');
            expect(doc.createdAt).toBeTruthy();
            expect(doc.updatedAt).toBeTruthy();
        });
    });

    describe('updatePlatform (admin-only)', () => {
        it('rejects and does not update when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(updatePlatform('p1', { name: 'Y' })).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
        it('sets fields but strips id/_id/createdAt when admin', async () => {
            await updatePlatform('p1', { name: 'Novo', id: 'hack', createdAt: 'nope' } as Partial<Platform>);
            expect(updateOne).toHaveBeenCalledTimes(1);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'p1' });
            expect(update.$set.name).toBe('Novo');
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
            expect(update.$set.createdAt).toBeUndefined();
            expect(update.$set.updatedAt).toBeTruthy();
        });
    });

    describe('deletePlatform (admin-only)', () => {
        it('rejects and does not delete when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(deletePlatform('p1')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
        it('deletes by _id when admin', async () => {
            await deletePlatform('p1');
            expect(deleteOne).toHaveBeenCalledWith({ _id: 'p1' });
        });
    });
});
