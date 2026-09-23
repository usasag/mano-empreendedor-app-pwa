import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { listTutorials, getTutorial, createTutorial, updateTutorial, deleteTutorial } from './services';
import { requireAdmin, getCurrentUser } from '@/lib/auth/server';
import type { Tutorial } from '@/types/tutorial';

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
    getCurrentUser: vi.fn(async () => null),
}));

const base: Omit<Tutorial, 'id' | 'createdAt' | 'updatedAt'> = {
    title: 'Como abrir sua loja',
    description: 'Passo a passo',
    videoUrl: 'https://youtube.com/watch?v=x',
    category: 'loja',
    adminOnly: false,
    order: 1,
};

describe('Tutorials Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (vi.mocked(requireAdmin) as unknown as Mock).mockResolvedValue({ uid: 'admin', role: 'administrador' });
    });

    describe('listTutorials', () => {
        it('withholds adminOnly tutorials from non-admins', async () => {
            (vi.mocked(getCurrentUser) as unknown as Mock).mockResolvedValue(null);
            find.mockResolvedValue([]);
            await listTutorials();
            // The resources page also filters these client-side, but this is a
            // "use server" export: anyone could call it directly.
            expect(find).toHaveBeenCalledWith({ adminOnly: { $ne: true } }, expect.anything());
        });

        it('returns everything to an administrator', async () => {
            (vi.mocked(getCurrentUser) as unknown as Mock).mockResolvedValue({ uid: 'a', role: 'administrador' });
            find.mockResolvedValue([]);
            await listTutorials();
            expect(find).toHaveBeenCalledWith({}, expect.anything());
        });

        it('maps _id to id (no _id leak)', async () => {
            find.mockResolvedValue([{ _id: 't1', ...base, createdAt: 'a', updatedAt: 'b' }]);
            const result = await listTutorials();
            expect(result[0].id).toBe('t1');
            expect(result[0].title).toBe('Como abrir sua loja');
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
        });
    });

    describe('getTutorial', () => {
        it('returns a mapped tutorial when found', async () => {
            findOne.mockResolvedValue({ _id: 't1', ...base, createdAt: 'a', updatedAt: 'b' });
            expect((await getTutorial('t1'))?.id).toBe('t1');
        });
        it('returns null when missing', async () => {
            findOne.mockResolvedValue(null);
            expect(await getTutorial('nope')).toBeNull();
        });
    });

    describe('createTutorial (admin-only)', () => {
        it('rejects and does not insert when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(createTutorial(base)).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
        });
        it('inserts with _id + timestamps and returns the id when admin', async () => {
            const id = await createTutorial(base);
            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.title).toBe('Como abrir sua loja');
            expect(doc.createdAt).toBeTruthy();
            expect(doc.updatedAt).toBeTruthy();
        });
    });

    describe('updateTutorial (admin-only)', () => {
        it('rejects and does not update when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(updateTutorial('t1', { title: 'Y' })).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
        it('sets fields but strips id/_id/createdAt when admin', async () => {
            await updateTutorial('t1', { title: 'Novo', id: 'hack', createdAt: 'nope' } as Partial<Tutorial>);
            expect(updateOne).toHaveBeenCalledTimes(1);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 't1' });
            expect(update.$set.title).toBe('Novo');
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
            expect(update.$set.createdAt).toBeUndefined();
            expect(update.$set.updatedAt).toBeTruthy();
        });
    });

    describe('deleteTutorial (admin-only)', () => {
        it('rejects and does not delete when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(deleteTutorial('t1')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
        it('deletes by _id when admin', async () => {
            await deleteTutorial('t1');
            expect(deleteOne).toHaveBeenCalledWith({ _id: 't1' });
        });
    });
});
