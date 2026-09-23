import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import {
    listEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent,
    registerForEvent,
    checkUserRegistration,
    getEventRegistrations,
} from './services';
import { requireEventManager, requireUser } from '@/lib/auth/server';
import { notifyUsersInApp } from '@/features/notifications/notify';
import type { Event } from '@/types/event';
import type { UDVRegion } from '@/types';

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
    requireEventManager: vi.fn(async () => ({ uid: 'admin', role: 'administrador' })),
    requireUser: vi.fn(async () => ({ uid: 'user-123', role: 'membro' })),
}));

// Mock the write-path notifier so tests don't touch firebase-admin.
vi.mock('@/features/notifications/notify', () => ({
    getAllUserIds: vi.fn(async () => ['u1', 'u2']),
    notifyUsersInApp: vi.fn(async () => {}),
}));

vi.mock('@/lib/logger', () => ({
    createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const base: Omit<Event, 'id' | 'createdAt' | 'updatedAt'> = {
    title: 'Feira do Empreendedor',
    description: 'Encontro regional',
    date: '2026-08-01',
    time: '10:00',
    region: 'Sudeste' as UDVRegion,
    location: 'São Paulo, SP',
    category: 'Feira',
};

describe('Events Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (vi.mocked(requireEventManager) as unknown as Mock).mockResolvedValue({ uid: 'admin', role: 'administrador' });
        (vi.mocked(requireUser) as unknown as Mock).mockResolvedValue({ uid: 'user-123', role: 'membro' });
    });

    describe('listEvents', () => {
        it('maps _id to id', async () => {
            find.mockResolvedValue([{ _id: 'e1', ...base, createdAt: 'a', updatedAt: 'b' }]);
            const result = await listEvents();
            expect(result[0].id).toBe('e1');
            expect((result[0] as unknown as Record<string, unknown>)._id).toBeUndefined();
        });

        it('builds a region-in filter for a specific region', async () => {
            find.mockResolvedValue([]);
            await listEvents({ region: 'Sudeste' });
            const [query] = (find as Mock).mock.calls[0];
            expect(query.region).toEqual({ $in: ['Sudeste', 'Global'] });
        });

        it('builds a Global region filter', async () => {
            find.mockResolvedValue([]);
            await listEvents({ region: 'Global' });
            const [query] = (find as Mock).mock.calls[0];
            expect(query.region).toEqual({ $in: ['Global', ''] });
        });

        it('filters by category', async () => {
            find.mockResolvedValue([]);
            await listEvents({ category: 'Workshop' });
            const [query] = (find as Mock).mock.calls[0];
            expect(query.category).toBe('Workshop');
        });
    });

    describe('getEvent', () => {
        it('returns mapped event / null', async () => {
            findOne.mockResolvedValueOnce({ _id: 'e1', ...base, createdAt: 'a', updatedAt: 'b' });
            expect((await getEvent('e1'))?.id).toBe('e1');
            findOne.mockResolvedValueOnce(null);
            expect(await getEvent('nope')).toBeNull();
        });
    });

    describe('createEvent (admin-only + write-path notification)', () => {
        it('rejects and neither inserts nor notifies when requireEventManager throws', async () => {
            (vi.mocked(requireEventManager) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(createEvent(base)).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
            expect(notifyUsersInApp).not.toHaveBeenCalled();
        });

        it('inserts and dispatches an event_created notification when admin', async () => {
            // getUserIdsByRegion queries the users collection via find.
            find.mockResolvedValueOnce([{ _id: 'u1' }, { _id: 'u2' }]);
            const id = await createEvent(base);

            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.title).toBe('Feira do Empreendedor');
            expect(typeof doc.createdAt).toBe('string');

            expect(notifyUsersInApp).toHaveBeenCalledTimes(1);
            const [userIds, payload] = (vi.mocked(notifyUsersInApp) as unknown as Mock).mock.calls[0];
            expect(userIds).toEqual(['u1', 'u2']);
            expect(payload.type).toBe('event_created');
            expect(payload.link).toBe('/events');
            expect(payload.dedupeKey).toBe(`event:${id}:created`);
            expect(payload.metadata).toEqual({ eventId: id, eventTitle: 'Feira do Empreendedor' });
            expect(payload.titleEn).toBeTruthy();
            expect(payload.messageEn).toBeTruthy();
        });

        it('still creates the event if notification dispatch fails', async () => {
            find.mockRejectedValueOnce(new Error('mongo down'));
            const id = await createEvent(base);
            expect(id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(1);
        });
    });

    describe('updateEvent (admin-only)', () => {
        it('rejects when requireEventManager throws', async () => {
            (vi.mocked(requireEventManager) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(updateEvent('e1', { title: 'Y' })).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
        it('sets fields but strips id/_id/createdAt when admin', async () => {
            await updateEvent('e1', { title: 'Novo', id: 'hack', createdAt: 'x' } as Partial<Event>);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'e1' });
            expect(update.$set.title).toBe('Novo');
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
            expect(update.$set.createdAt).toBeUndefined();
        });
    });

    describe('deleteEvent (admin-only)', () => {
        it('rejects when requireEventManager throws', async () => {
            (vi.mocked(requireEventManager) as unknown as Mock).mockRejectedValueOnce(new Error('FORBIDDEN'));
            await expect(deleteEvent('e1')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
        it('deletes by _id when admin', async () => {
            await deleteEvent('e1');
            expect(deleteOne).toHaveBeenCalledWith({ _id: 'e1' });
        });
    });

    function futureEventDoc() {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return { _id: 'event-456', title: 'Futuro', date: d.toISOString().slice(0, 10), time: '20:00' };
}

function pastEventDoc() {
    const d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return { _id: 'event-456', title: 'Passado', date: d.toISOString().slice(0, 10), time: '20:00' };
}

describe('registerForEvent (self-only or admin)', () => {
        it('rejects when caller is not the registering user and not admin', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'someone-else', role: 'membro' });
            await expect(registerForEvent('user-123', 'event-456')).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });

        it('registers the caller for themselves', async () => {
            findOne.mockResolvedValueOnce(futureEventDoc());
            await registerForEvent('user-123', 'event-456');
            const [filter, update, upsert] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'event-456_user-123' });
            expect(update.$set.userId).toBe('user-123');
            expect(update.$set.eventId).toBe('event-456');
            expect(update.$set.status).toBe('registered');
            expect(upsert).toBe(true);
        });

        it('allows an admin to register another user', async () => {
            (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid: 'admin', role: 'administrador' });
            findOne.mockResolvedValueOnce(futureEventDoc());
            await registerForEvent('user-123', 'event-456');
            expect(updateOne).toHaveBeenCalledTimes(1);
        });

        it('refuses to register for an event that already happened', async () => {
            findOne.mockResolvedValueOnce(pastEventDoc());
            await expect(registerForEvent('user-123', 'event-456')).rejects.toThrow('EVENT_CLOSED');
            expect(updateOne).not.toHaveBeenCalled();
        });

        it('refuses to register for an event that does not exist', async () => {
            findOne.mockResolvedValueOnce(null);
            await expect(registerForEvent('user-123', 'event-456')).rejects.toThrow('Event not found');
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('checkUserRegistration', () => {
        it('returns true when a registration exists, false otherwise', async () => {
            findOne.mockResolvedValueOnce({ _id: 'event-456_user-123', userId: 'user-123' });
            expect(await checkUserRegistration('user-123', 'event-456')).toBe(true);
            findOne.mockResolvedValueOnce(null);
            expect(await checkUserRegistration('user-123', 'event-456')).toBe(false);
        });
    });

    describe('getEventRegistrations', () => {
        it('returns the registered user ids for an event', async () => {
            find.mockResolvedValueOnce([{ userId: 'user-1' }, { userId: 'user-2' }]);
            const result = await getEventRegistrations('event-456');
            expect(result).toEqual(['user-1', 'user-2']);
        });
    });
});
