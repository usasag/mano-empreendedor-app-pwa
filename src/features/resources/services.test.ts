import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { listResources, getResource, createResource, updateResource, deleteResource } from './services';
import { requireAdmin } from '@/lib/auth/server';
import { getAllUserIds, notifyUsersInApp } from '@/features/notifications/notify';
import type { Resource } from '@/types/resource';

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

// Mock the write-path notifier so tests don't touch firebase-admin.
vi.mock('@/features/notifications/notify', () => ({
    getAllUserIds: vi.fn(async () => ['u1', 'u2']),
    notifyUsersInApp: vi.fn(async () => {}),
}));

vi.mock('@/lib/logger', () => ({
    createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const base: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'> = {
    title: 'Guia MEI',
    description: 'Como formalizar',
    category: 'Jurídico',
    type: 'PDF',
    url: 'https://drive.google.com/file/abc',
};

describe('Resources Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (vi.mocked(requireAdmin) as unknown as Mock).mockResolvedValue({ uid: 'admin', role: 'administrador' });
        (vi.mocked(getAllUserIds) as unknown as Mock).mockResolvedValue(['u1', 'u2']);
    });

    describe('listResources', () => {
        it('maps _id to id', async () => {
            find.mockResolvedValue([{ _id: 'r1', ...base, createdAt: 'a', updatedAt: 'b' }]);
            const result = await listResources();
            expect(result[0].id).toBe('r1');
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
        });
    });

    describe('getResource', () => {
        it('returns mapped resource / null', async () => {
            findOne.mockResolvedValueOnce({ _id: 'r1', ...base, createdAt: 'a', updatedAt: 'b' });
            expect((await getResource('r1'))?.id).toBe('r1');
            findOne.mockResolvedValueOnce(null);
            expect(await getResource('nope')).toBeNull();
        });
    });

    describe('createResource (admin-only + write-path notification)', () => {
        it('rejects and neither inserts nor notifies when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(createResource(base)).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
            expect(notifyUsersInApp).not.toHaveBeenCalled();
        });

        it('inserts and dispatches a resource_created notification to all users when admin', async () => {
            const id = await createResource(base);
            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.title).toBe('Guia MEI');

            expect(notifyUsersInApp).toHaveBeenCalledTimes(1);
            const [userIds, payload] = (vi.mocked(notifyUsersInApp) as unknown as Mock).mock.calls[0];
            expect(userIds).toEqual(['u1', 'u2']);
            expect(payload.type).toBe('resource_created');
            expect(payload.link).toBe('/resources');
            expect(payload.dedupeKey).toBe(`resource:${id}:created`);
            expect(payload.titleEn).toBeTruthy();
        });

        it('still creates the resource if notification dispatch fails', async () => {
            (vi.mocked(getAllUserIds) as unknown as Mock).mockRejectedValueOnce(new Error('notify down'));
            const id = await createResource(base);
            expect(id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(1);
        });
    });

    describe('updateResource (admin-only)', () => {
        it('rejects when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(updateResource('r1', { title: 'Y' })).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
        it('sets fields but strips id/_id/createdAt when admin', async () => {
            await updateResource('r1', { title: 'Novo', id: 'hack', createdAt: 'x' } as Partial<Resource>);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'r1' });
            expect(update.$set.title).toBe('Novo');
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
            expect(update.$set.createdAt).toBeUndefined();
        });
    });

    describe('deleteResource (admin-only)', () => {
        it('rejects when requireAdmin throws', async () => {
            (vi.mocked(requireAdmin) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(deleteResource('r1')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
        it('deletes by _id when admin', async () => {
            await deleteResource('r1');
            expect(deleteOne).toHaveBeenCalledWith({ _id: 'r1' });
        });
    });
});
