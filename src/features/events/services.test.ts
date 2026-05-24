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
    EVENTS_COLLECTION
} from './services';
import * as firestore from 'firebase/firestore';
import type { UDVRegion } from '@/types';

vi.mock('firebase/firestore', () => {
    const mockDoc = { id: 'mock-doc' };
    const mockCollection = { id: 'mock-collection' };
    return {
        collection: vi.fn(() => mockCollection),
        doc: vi.fn(() => mockDoc),
        getDoc: vi.fn(),
        getDocs: vi.fn(),
        query: vi.fn(),
        where: vi.fn(),
        orderBy: vi.fn(),
        addDoc: vi.fn(),
        setDoc: vi.fn(),
        updateDoc: vi.fn(),
        deleteDoc: vi.fn(),
        serverTimestamp: vi.fn(() => 'mock-timestamp'),
    };
});

vi.mock('@/lib/firebase', () => ({
    db: {},
}));

describe('events services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getEvent', () => {
        it('should return event data when it exists', async () => {
            const mockDocSnap = {
                exists: () => true,
                id: 'event-1',
                data: () => ({ title: 'Test Event' }),
            };
            (firestore.getDoc as Mock).mockResolvedValue(mockDocSnap);

            const result = await getEvent('event-1');

            expect(result).toEqual({ id: 'event-1', title: 'Test Event' });
            expect(firestore.doc).toHaveBeenCalledWith(expect.anything(), EVENTS_COLLECTION, 'event-1');
        });

        it('should return null when event does not exist', async () => {
            const mockDocSnap = {
                exists: () => false,
            };
            (firestore.getDoc as Mock).mockResolvedValue(mockDocSnap);

            const result = await getEvent('event-2');

            expect(result).toBeNull();
        });
    });

    describe('listEvents', () => {
        it('should list all events when no filters are provided', async () => {
            const mockQuerySnapshot = {
                docs: [
                    { id: '1', data: () => ({ title: 'Event 1' }) },
                    { id: '2', data: () => ({ title: 'Event 2' }) },
                ],
            };
            (firestore.getDocs as Mock).mockResolvedValue(mockQuerySnapshot);

            const result = await listEvents();

            expect(result).toHaveLength(2);
            expect(result[0]).toEqual({ id: '1', title: 'Event 1' });
            expect(firestore.orderBy).toHaveBeenCalledWith('date', 'asc');
            expect(firestore.query).toHaveBeenCalled();
        });

        it('should filter events by region', async () => {
            (firestore.getDocs as Mock).mockResolvedValue({ docs: [] });

            await listEvents({ region: 'Sudeste' });

            expect(firestore.where).toHaveBeenCalledWith('region', 'in', ['Sudeste', 'Global']);
        });

        it('should filter global events', async () => {
            (firestore.getDocs as Mock).mockResolvedValue({ docs: [] });

            await listEvents({ region: 'Global' });

            expect(firestore.where).toHaveBeenCalledWith('region', 'in', ['Global', '']);
        });

        it('should filter events by category', async () => {
            (firestore.getDocs as Mock).mockResolvedValue({ docs: [] });

            await listEvents({ category: 'Workshop' });

            expect(firestore.where).toHaveBeenCalledWith('category', '==', 'Workshop');
        });
    });

    describe('createEvent', () => {
        it('should create a new event and return its ID', async () => {
            const mockDocRef = { id: 'new-event-id' };
            (firestore.addDoc as Mock).mockResolvedValue(mockDocRef);

            const eventData = {
                title: 'New Event',
                description: 'Description',
                date: '2023-12-01',
                time: '10:00',
                region: 'SUDESTE' as UDVRegion,
                location: 'São Paulo',
                category: 'Workshop',
            };

            const result = await createEvent(eventData);

            expect(result).toBe('new-event-id');
            expect(firestore.addDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    ...eventData,
                    createdAt: 'mock-timestamp',
                    updatedAt: 'mock-timestamp',
                })
            );
        });
    });

    describe('updateEvent', () => {
        it('should update an existing event', async () => {
            const eventId = 'event-1';
            const updateData = { title: 'Updated Title' };

            await updateEvent(eventId, updateData);

            expect(firestore.updateDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    title: 'Updated Title',
                    updatedAt: 'mock-timestamp',
                })
            );
        });
    });

    describe('deleteEvent', () => {
        it('should delete an event', async () => {
            const eventId = 'event-1';

            await deleteEvent(eventId);

            expect(firestore.deleteDoc).toHaveBeenCalled();
            expect(firestore.doc).toHaveBeenCalledWith(expect.anything(), EVENTS_COLLECTION, eventId);
        });
    });

    describe('registerForEvent', () => {
        it('should register a user for an event', async () => {
            const userId = 'user-123';
            const eventId = 'event-456';

            await registerForEvent(userId, eventId);

            expect(firestore.setDoc).toHaveBeenCalledWith(
                expect.anything(),
                expect.objectContaining({
                    userId,
                    eventId,
                    registeredAt: 'mock-timestamp',
                    status: 'registered',
                })
            );
        });
    });

    describe('checkUserRegistration', () => {
        it('should return true if user is registered', async () => {
            (firestore.getDoc as Mock).mockResolvedValue({
                exists: () => true,
            });

            const result = await checkUserRegistration('user-123', 'event-456');

            expect(result).toBe(true);
        });

        it('should return false if user is not registered', async () => {
            (firestore.getDoc as Mock).mockResolvedValue({
                exists: () => false,
            });

            const result = await checkUserRegistration('user-123', 'event-456');

            expect(result).toBe(false);
        });
    });

    describe('getEventRegistrations', () => {
        it('should return all registered user IDs for an event', async () => {
            const mockQuerySnapshot = {
                docs: [
                    { data: () => ({ userId: 'user-1' }) },
                    { data: () => ({ userId: 'user-2' }) },
                ],
            };
            (firestore.getDocs as Mock).mockResolvedValue(mockQuerySnapshot);

            const result = await getEventRegistrations('event-456');

            expect(result).toEqual(['user-1', 'user-2']);
        });
    });
});
