import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import {
    createDesapegaItem,
    updateDesapegaItem,
    deleteDesapegaItem,
    updateDesapegaItemStatus,
    joinChatGroup,
    leaveChatGroup,
    markMessagesAsRead,
    sendChatMessage,
} from './services';
import { requireUser } from '@/lib/auth/server';
import type { UDVRegion, DesapegaItemStatus, DesapegaItemCondition } from '@/types';

const insertOne = vi.fn();
const updateOne = vi.fn();
const findOne = vi.fn();
const deleteOne = vi.fn();
const updateMany = vi.fn();
const find = vi.fn();

vi.mock('@/lib/mongodb', () => ({
    mongoDb: {
        collection: () => ({
            insertOne,
            updateOne,
            findOne,
            find,
            deleteOne,
            updateMany,
            count: vi.fn(),
        }),
    },
}));

vi.mock('@/lib/storage/r2-server', () => ({
    deleteR2Object: vi.fn(),
}));

vi.mock('@/lib/auth/server', () => ({
    requireUser: vi.fn(async () => ({ uid: 'test-uid', role: 'administrador' })),
    requireAdmin: vi.fn(async () => ({ uid: 'test-uid', role: 'administrador' })),
    requireRole: vi.fn(async () => ({ uid: 'test-uid', role: 'administrador' })),
    getCurrentUser: vi.fn(async () => ({ uid: 'test-uid', role: 'administrador' })),
}));

vi.mock('@/lib/logger', () => ({
    createLogger: () => ({
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    }),
}));

const ADMIN_UID = 'test-uid';

/** Override the caller for the next requireUser() call. */
function asCaller(uid: string, role: string = 'membro') {
    (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid, role });
}

function makeItemData(sellerId: string) {
    return {
        title: 'Test Item',
        description: 'Test Description',
        price: 100,
        sellerId,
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
}

function makeItemDoc(sellerId: string, images: string[] = []) {
    const now = new Date().toISOString();
    return {
        _id: 'item123',
        id: 'item123',
        sellerId,
        images,
        createdAt: now,
        updatedAt: now,
    };
}

describe('Desapega Services', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Re-establish a stable admin default after clearAllMocks so tests that
        // don't override the caller behave like the original suite.
        (vi.mocked(requireUser) as unknown as Mock).mockReset();
        (vi.mocked(requireUser) as unknown as Mock).mockResolvedValue({ uid: ADMIN_UID, role: 'administrador' });
        findOne.mockReset();
        findOne.mockResolvedValue(null);
    });

    describe('createDesapegaItem', () => {
        it('persists the provided image URLs without re-uploading', async () => {
            const imageUrls = [
                'https://cdn.example.com/desapega/a.jpg',
                'https://cdn.example.com/desapega/b.jpg',
            ];

            const data = makeItemData('user123');

            const result = await createDesapegaItem(data, imageUrls);

            expect(result.images).toEqual(imageUrls);
            expect(result.id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(1);
            const inserted = (insertOne as Mock).mock.calls[0][0];
            expect(inserted.images).toEqual(imageUrls);
            expect(inserted._id).toBe(result.id);
            expect(inserted.whatsappLink).toContain('wa.me');
        });

        it('rejects with FORBIDDEN when sellerId is not the caller and caller is not admin', async () => {
            asCaller('someone-else', 'membro');
            const data = makeItemData('user123');

            await expect(createDesapegaItem(data, [])).rejects.toThrow('FORBIDDEN');
            expect(insertOne).not.toHaveBeenCalled();
        });

        it('succeeds when the caller creates an item for themselves', async () => {
            asCaller('user123', 'membro');
            const data = makeItemData('user123');

            const result = await createDesapegaItem(data, []);

            expect(result.sellerId).toBe('user123');
            expect(insertOne).toHaveBeenCalledTimes(1);
        });
    });

    describe('updateDesapegaItem', () => {
        it('appends new image URLs to the existing ones', async () => {
            (findOne as Mock).mockResolvedValue({
                _id: 'item123',
                id: 'item123',
                images: ['https://cdn.example.com/desapega/old.jpg'],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            });

            await updateDesapegaItem('item123', { title: 'New Title' }, [
                'https://cdn.example.com/desapega/new.jpg',
            ]);

            expect(updateOne).toHaveBeenCalledTimes(1);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: 'item123' });
            expect(update.$set.title).toBe('New Title');
            expect(update.$set.images).toEqual([
                'https://cdn.example.com/desapega/old.jpg',
                'https://cdn.example.com/desapega/new.jpg',
            ]);
        });

        it('succeeds for the item owner (non-admin)', async () => {
            asCaller('owner-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await updateDesapegaItem('item123', { title: 'Owner Update' });

            expect(updateOne).toHaveBeenCalledTimes(1);
        });

        it('succeeds for an administrator even when not the owner', async () => {
            // default caller is admin
            findOne.mockResolvedValue(makeItemDoc('someone-else'));

            await updateDesapegaItem('item123', { title: 'Admin Update' });

            expect(updateOne).toHaveBeenCalledTimes(1);
        });

        it('ignores fields a seller may not set and rebuilds the WhatsApp link server-side', async () => {
            asCaller('owner-uid', 'membro');
            findOne.mockResolvedValue({ ...makeItemDoc('owner-uid'), title: 'Old', sellerPhone: '11999999999' });

            await updateDesapegaItem('item123', {
                title: 'New',
                whatsappLink: 'javascript:alert(1)',
                sellerId: 'someone-else',
                status: 'sold',
            } as Parameters<typeof updateDesapegaItem>[1]);

            const $set = (updateOne as Mock).mock.calls[0][1].$set;
            expect($set.title).toBe('New');
            expect($set.sellerId).toBeUndefined();
            expect($set.status).toBeUndefined();
            expect($set.whatsappLink).toMatch(/^https:\/\/wa\.me\/5511999999999\?text=/);
        });

        it('rejects with FORBIDDEN for a non-owner non-admin caller', async () => {
            asCaller('intruder-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await expect(
                updateDesapegaItem('item123', { title: 'Hacked' })
            ).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('deleteDesapegaItem', () => {
        it('succeeds for the item owner (non-admin)', async () => {
            asCaller('owner-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await deleteDesapegaItem('item123');

            expect(deleteOne).toHaveBeenCalledTimes(1);
        });

        it('succeeds for an administrator even when not the owner', async () => {
            findOne.mockResolvedValue(makeItemDoc('someone-else'));

            await deleteDesapegaItem('item123');

            expect(deleteOne).toHaveBeenCalledTimes(1);
        });

        it('rejects with FORBIDDEN for a non-owner non-admin caller', async () => {
            asCaller('intruder-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await expect(deleteDesapegaItem('item123')).rejects.toThrow('FORBIDDEN');
            expect(deleteOne).not.toHaveBeenCalled();
        });
    });

    describe('price rule', () => {
        it('rejects a listing with no price that is not marked negotiable', async () => {
            await expect(
                createDesapegaItem({ ...makeItemData('user123'), price: 0 }, [])
            ).rejects.toThrow('INVALID_PRICE');
            expect(insertOne).not.toHaveBeenCalled();
        });

        it('accepts a negotiable listing stored with price 0', async () => {
            await createDesapegaItem({ ...makeItemData('user123'), price: 0, priceNegotiable: true }, []);

            const inserted = (insertOne as Mock).mock.calls[0][0];
            expect(inserted.priceNegotiable).toBe(true);
            expect(inserted.price).toBe(0);
        });

        it('rejects an update that clears the price without marking it negotiable', async () => {
            findOne.mockResolvedValue(makeItemDoc('user123'));

            await expect(
                updateDesapegaItem('item123', { price: 0, priceNegotiable: false })
            ).rejects.toThrow('INVALID_PRICE');
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('updateDesapegaItemStatus', () => {
        it('succeeds for the item owner (non-admin)', async () => {
            asCaller('owner-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await updateDesapegaItemStatus('item123', 'sold' as DesapegaItemStatus);

            expect(updateOne).toHaveBeenCalledTimes(1);
        });

        it('saves the donation choice made when marking as sold', async () => {
            asCaller('owner-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await updateDesapegaItemStatus('item123', 'sold' as DesapegaItemStatus, {
                donationType: 'donate',
                donationNucleo: 'Núcleo Teste',
            });

            const update = (updateOne as Mock).mock.calls[0][1];
            expect(update.$set).toMatchObject({
                status: 'sold',
                donationType: 'donate',
                donationNucleo: 'Núcleo Teste',
            });
        });

        it('succeeds for an administrator even when not the owner', async () => {
            findOne.mockResolvedValue(makeItemDoc('someone-else'));

            await updateDesapegaItemStatus('item123', 'sold' as DesapegaItemStatus);

            expect(updateOne).toHaveBeenCalledTimes(1);
        });

        it('rejects with FORBIDDEN for a non-owner non-admin caller', async () => {
            asCaller('intruder-uid', 'membro');
            findOne.mockResolvedValue(makeItemDoc('owner-uid'));

            await expect(
                updateDesapegaItemStatus('item123', 'sold' as DesapegaItemStatus)
            ).rejects.toThrow('FORBIDDEN');
            expect(updateOne).not.toHaveBeenCalled();
        });
    });

    describe('chat authorization', () => {
        describe('joinChatGroup', () => {
            it('rejects when userId is not the caller (non-admin)', async () => {
                asCaller('caller-uid', 'membro');

                await expect(
                    joinChatGroup('group1', 'other-uid', 'Other')
                ).rejects.toThrow('FORBIDDEN');
                expect(insertOne).not.toHaveBeenCalled();
            });

            it('succeeds when the caller joins for themselves', async () => {
                asCaller('caller-uid', 'membro');
                findOne.mockResolvedValue(null);

                await joinChatGroup('group1', 'caller-uid', 'Caller');

                expect(insertOne).toHaveBeenCalledTimes(1);
            });
        });

        describe('leaveChatGroup', () => {
            it('rejects when userId is not the caller (non-admin)', async () => {
                asCaller('caller-uid', 'membro');

                await expect(
                    leaveChatGroup('group1', 'other-uid')
                ).rejects.toThrow('FORBIDDEN');
                expect(deleteOne).not.toHaveBeenCalled();
            });

            it('succeeds when the caller leaves for themselves', async () => {
                asCaller('caller-uid', 'membro');

                await leaveChatGroup('group1', 'caller-uid');

                expect(deleteOne).toHaveBeenCalledTimes(1);
            });
        });

        describe('markMessagesAsRead', () => {
            it('rejects when userId is not the caller (non-admin)', async () => {
                asCaller('caller-uid', 'membro');

                await expect(
                    markMessagesAsRead('group1', 'other-uid')
                ).rejects.toThrow('FORBIDDEN');
                expect(updateMany).not.toHaveBeenCalled();
            });

            it('succeeds when the caller marks their own messages read', async () => {
                asCaller('caller-uid', 'membro');

                await markMessagesAsRead('group1', 'caller-uid');

                expect(updateMany).toHaveBeenCalledTimes(1);
            });
        });

        describe('sendChatMessage', () => {
            it('rejects when senderId is not the caller (non-admin)', async () => {
                asCaller('caller-uid', 'membro');

                await expect(
                    sendChatMessage('group1', 'other-uid', 'Other', undefined, 'hi')
                ).rejects.toThrow('FORBIDDEN');
                expect(insertOne).not.toHaveBeenCalled();
            });

            it('succeeds when the caller sends as themselves', async () => {
                asCaller('caller-uid', 'membro');

                const msg = await sendChatMessage(
                    'group1',
                    'caller-uid',
                    'Caller',
                    undefined,
                    'hello'
                );

                expect(msg.senderId).toBe('caller-uid');
                expect(insertOne).toHaveBeenCalledTimes(1);
            });
        });
    });
});
