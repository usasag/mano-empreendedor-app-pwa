import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import {
    listStores,
    listAllProducts,
    listStoreLocations,
    countStores,
    countProducts,
    getStoresByOwner,
    registerStore,
    updateStore,
    createProduct,
    updateProduct,
    deleteProduct,
    updateStoreStatus,
    updateProductStatus,
} from './services';
import { mongoDb } from '@/lib/mongodb';

const find = vi.fn();
const findOne = vi.fn();
const insertOne = vi.fn();
const updateOne = vi.fn();
const deleteOne = vi.fn();
const updateMany = vi.fn();
const count = vi.fn();

vi.mock('@/lib/mongodb', () => ({
    mongoDb: {
        collection: () => ({
            find,
            findOne,
            insertOne,
            updateOne,
            deleteOne,
            updateMany,
            count,
        }),
    },
}));

vi.mock('@/lib/analytics/tracker', () => ({
    analyticsTracker: new Proxy({}, { get: () => vi.fn() }),
}));

const requireUser = vi.fn();
const requireAdmin = vi.fn();

vi.mock('@/lib/auth/server', () => ({
    requireUser: () => requireUser(),
    requireAdmin: () => requireAdmin(),
}));

const OWNER = { uid: 'owner1', email: 'owner@example.com', role: 'vendedor' as const };
const OTHER = { uid: 'other1', email: 'other@example.com', role: 'vendedor' as const };
const ADMIN = { uid: 'admin1', email: 'admin@example.com', role: 'administrador' as const };

const ownedStore = { _id: 'store1', id: 'store1', ownerId: 'owner1' } as never;

beforeEach(() => {
    vi.clearAllMocks();
    // Sensible defaults; individual tests override as needed.
    requireUser.mockResolvedValue(OWNER);
    requireAdmin.mockResolvedValue(ADMIN);
    findOne.mockResolvedValue(ownedStore);
    insertOne.mockResolvedValue(undefined);
    updateOne.mockResolvedValue(undefined);
    deleteOne.mockResolvedValue(undefined);
});

describe('getStoresByOwner', () => {
    it('queries stores by owner with a bounded limit', async () => {
        find.mockResolvedValue([]);

        await getStoresByOwner('owner1');

        expect(mongoDb).toBeDefined();
        expect(find).toHaveBeenCalledTimes(1);
        const [filter, options] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ ownerId: 'owner1' });
        expect(options.limit).toBe(100);
        expect(options.sort).toEqual({ createdAt: -1 });
    });

    it("refuses to list another member’s stores", async () => {
        requireUser.mockResolvedValue(OTHER);

        await expect(getStoresByOwner('owner1')).rejects.toThrow('FORBIDDEN');
        expect(find).not.toHaveBeenCalled();
    });

    it("lets an administrator list any member’s stores", async () => {
        requireUser.mockResolvedValue(ADMIN);
        find.mockResolvedValue([]);

        await expect(getStoresByOwner('owner1')).resolves.toEqual([]);
        expect(find).toHaveBeenCalledTimes(1);
    });
});

const registerData = {
    name: 'Loja Teste',
    goal: 'Vender bem',
    categories: ['artesanato'],
    owner: { userId: 'owner1', name: 'Owner', email: 'owner@example.com' } as never,
};

describe('registerStore authorization', () => {
    it('rejects when userId !== caller uid and caller is not admin', async () => {
        requireUser.mockResolvedValue(OWNER);

        await expect(registerStore('someoneElse', registerData)).rejects.toThrow('FORBIDDEN');
        expect(insertOne).not.toHaveBeenCalled();
    });

    it('succeeds when userId === caller uid', async () => {
        requireUser.mockResolvedValue(OWNER);

        const id = await registerStore('owner1', registerData);

        expect(typeof id).toBe('string');
        expect(insertOne).toHaveBeenCalledTimes(1);
        const [inserted] = (insertOne as Mock).mock.calls[0];
        expect(inserted.ownerId).toBe('owner1');
    });

    it('succeeds when caller is admin acting for another user', async () => {
        requireUser.mockResolvedValue(ADMIN);

        await expect(registerStore('someoneElse', registerData)).resolves.toBeTypeOf('string');
        expect(insertOne).toHaveBeenCalledTimes(1);
    });
});

describe('updateStore authorization', () => {
    it('rejects when caller is neither store owner nor admin', async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(ownedStore); // ownerId: owner1 !== other1

        await expect(updateStore('store1', { name: 'x' })).rejects.toThrow('FORBIDDEN');
        expect(updateOne).not.toHaveBeenCalled();
    });

    it('succeeds for the store owner', async () => {
        requireUser.mockResolvedValue(OWNER);
        findOne.mockResolvedValue(ownedStore);

        await updateStore('store1', { name: 'Novo Nome' });

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: 'store1' });
        expect(update.$set.name).toBe('Novo Nome');
    });

    it('strips status/adminComment for a non-admin owner', async () => {
        requireUser.mockResolvedValue(OWNER);
        findOne.mockResolvedValue(ownedStore);

        await updateStore('store1', {
            name: 'Novo Nome',
            status: 'approved' as never,
            adminComment: 'self approve' as never,
        });

        const [, update] = (updateOne as Mock).mock.calls[0];
        expect(update.$set).not.toHaveProperty('status');
        expect(update.$set).not.toHaveProperty('adminComment');
        expect(update.$set.name).toBe('Novo Nome');
    });

    it('lets an admin set status', async () => {
        requireUser.mockResolvedValue(ADMIN);

        await updateStore('store1', { status: 'approved' as never, adminComment: 'ok' as never });

        const [, update] = (updateOne as Mock).mock.calls[0];
        expect(update.$set.status).toBe('approved');
        expect(update.$set.adminComment).toBe('ok');
    });
});

const productData = {
    title: 'Produto',
    description: 'desc',
    price: 10,
    category: 'artesanato',
    images: [],
} as never;

describe('createProduct authorization', () => {
    it('rejects when caller is neither store owner nor admin', async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(ownedStore);

        await expect(createProduct('store1', productData)).rejects.toThrow('FORBIDDEN');
        expect(insertOne).not.toHaveBeenCalled();
    });

    it('succeeds for the store owner', async () => {
        requireUser.mockResolvedValue(OWNER);
        findOne.mockResolvedValue(ownedStore);

        const id = await createProduct('store1', productData);

        expect(typeof id).toBe('string');
        expect(insertOne).toHaveBeenCalledTimes(1);
    });

    it('succeeds for an admin', async () => {
        requireUser.mockResolvedValue(ADMIN);

        await expect(createProduct('store1', productData)).resolves.toBeTypeOf('string');
        expect(insertOne).toHaveBeenCalledTimes(1);
    });
});

describe('deleteProduct authorization', () => {
    it('rejects when caller is neither store owner nor admin', async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(ownedStore);

        await expect(deleteProduct('store1', 'prod1')).rejects.toThrow('FORBIDDEN');
        expect(deleteOne).not.toHaveBeenCalled();
    });

    it('succeeds for the store owner', async () => {
        requireUser.mockResolvedValue(OWNER);
        findOne.mockResolvedValue(ownedStore);

        await deleteProduct('store1', 'prod1');

        expect(deleteOne).toHaveBeenCalledTimes(1);
        const [filter] = (deleteOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: 'prod1', storeId: 'store1' });
    });
});

describe('updateProduct authorization', () => {
    it('rejects when caller is neither store owner nor admin', async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(ownedStore);

        await expect(updateProduct('store1', 'prod1', { title: 'x' })).rejects.toThrow('FORBIDDEN');
        expect(updateOne).not.toHaveBeenCalled();
    });

    it('strips status for a non-admin owner', async () => {
        requireUser.mockResolvedValue(OWNER);
        findOne.mockResolvedValue(ownedStore);

        await updateProduct('store1', 'prod1', {
            title: 'Novo',
            status: 'approved' as never,
        });

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: 'prod1', storeId: 'store1' });
        expect(update.$set).not.toHaveProperty('status');
        expect(update.$set.title).toBe('Novo');
    });

    it('lets an admin set status', async () => {
        requireUser.mockResolvedValue(ADMIN);

        await updateProduct('store1', 'prod1', { status: 'approved' as never });

        const [, update] = (updateOne as Mock).mock.calls[0];
        expect(update.$set.status).toBe('approved');
    });
});

describe('updateStoreStatus admin gate', () => {
    it('rejects when requireAdmin throws', async () => {
        requireAdmin.mockRejectedValue(new Error('FORBIDDEN'));

        await expect(updateStoreStatus('store1', 'approved' as never, 'ok')).rejects.toThrow('FORBIDDEN');
        expect(updateOne).not.toHaveBeenCalled();
    });

    it('succeeds for an admin', async () => {
        requireAdmin.mockResolvedValue(ADMIN);

        await updateStoreStatus('store1', 'approved' as never, 'ok');

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: 'store1' });
        expect(update.$set.status).toBe('approved');
        expect(update.$set.adminComment).toBe('ok');
    });
});

describe('updateProductStatus admin gate', () => {
    it('rejects when requireAdmin throws', async () => {
        requireAdmin.mockRejectedValue(new Error('FORBIDDEN'));

        await expect(updateProductStatus('store1', 'prod1', 'approved' as never)).rejects.toThrow('FORBIDDEN');
        expect(updateOne).not.toHaveBeenCalled();
    });

    it('succeeds for an admin', async () => {
        requireAdmin.mockResolvedValue(ADMIN);

        await updateProductStatus('store1', 'prod1', 'approved' as never);

        expect(updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: 'prod1' });
        expect(update.$set.status).toBe('approved');
    });
});

describe('location filtering', () => {
    it('asks for no location at all when the buyer set no filter', async () => {
        // The regression that would matter most: an extra clause here would
        // hide every shop that has not filled its address in yet.
        find.mockResolvedValue([]);

        await listStores();

        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ status: 'approved' });
    });

    it('lists products from every approved shop when no city is chosen', async () => {
        find.mockResolvedValueOnce([{ _id: 's1' }, { _id: 's2' }]);
        find.mockResolvedValueOnce([]);

        await listAllProducts();

        const [storeFilter] = (find as Mock).mock.calls[0];
        expect(storeFilter).toEqual({ status: 'approved' });
    });

    it('narrows approved shops to the chosen city and state', async () => {
        find.mockResolvedValue([]);

        await listStores({ state: 'AM', city: 'Manaus' });

        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ status: 'approved', state: 'AM', city: 'Manaus' });
    });

    it('omits the clauses a buyer did not ask for', async () => {
        find.mockResolvedValue([]);

        await listStores({ state: 'AM' });

        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ status: 'approved', state: 'AM' });
        expect(filter).not.toHaveProperty('city');
    });

    it('finds products through their shop, not a copy of the address', async () => {
        // Products carry no city of their own: the first query picks the shops
        // in that city, the second asks only for their products. A seller who
        // moves therefore moves their whole catalogue with them.
        find.mockResolvedValueOnce([{ _id: 'store-manaus' }]);
        find.mockResolvedValueOnce([]);

        await listAllProducts({ state: 'AM', city: 'Manaus' });

        const [storeFilter] = (find as Mock).mock.calls[0];
        expect(storeFilter).toEqual({ status: 'approved', state: 'AM', city: 'Manaus' });

        const [productFilter] = (find as Mock).mock.calls[1];
        expect(productFilter).toMatchObject({
            status: 'approved',
            storeId: { $in: ['store-manaus'] },
        });
    });

    it('returns nothing when no shop sits in the chosen city', async () => {
        find.mockResolvedValueOnce([]);

        await expect(listAllProducts({ city: 'Cidade Sem Loja' })).resolves.toEqual([]);
        // No point asking the products collection at all.
        expect(find).toHaveBeenCalledTimes(1);
    });
});

describe('listStoreLocations', () => {
    it('offers each city once, ordered, and never one without a shop', async () => {
        find.mockResolvedValue([
            { state: 'SP', city: 'São Paulo' },
            { state: 'AM', city: 'Manaus' },
            { state: 'SP', city: 'São Paulo' },
            { state: 'AM', city: 'Novo Airão' },
        ]);

        await expect(listStoreLocations()).resolves.toEqual([
            { state: 'AM', city: 'Manaus' },
            { state: 'AM', city: 'Novo Airão' },
            { state: 'SP', city: 'São Paulo' },
        ]);
    });

    it('keeps a shop that has a state but no city yet', async () => {
        // The shape most existing shops land in first, once an owner picks a
        // state and saves before choosing the city. It must still feed the
        // state filter rather than vanishing.
        find.mockResolvedValue([{ state: 'AM', city: '' }, { state: 'AM', city: 'Manaus' }]);

        await expect(listStoreLocations()).resolves.toEqual([
            { state: 'AM', city: '' },
            { state: 'AM', city: 'Manaus' },
        ]);
    });

    it('skips shops that never filled their address in', async () => {
        find.mockResolvedValue([
            { state: '', city: '' },
            { city: '  ' },
            {},
            { state: 'AM', city: 'Manaus' },
        ]);

        await expect(listStoreLocations()).resolves.toEqual([{ state: 'AM', city: 'Manaus' }]);
    });

    it('only counts shops that cleared review', async () => {
        find.mockResolvedValue([]);

        await listStoreLocations();

        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ status: 'approved' });
    });
});

describe('pagination', () => {
    it('passes the offset through so the next page starts where the last ended', async () => {
        find.mockResolvedValueOnce([{ _id: 's1' }]);
        find.mockResolvedValueOnce([]);

        await listAllProducts(undefined, 40, 80);

        const [, options] = (find as Mock).mock.calls[1];
        expect(options).toMatchObject({ limit: 40, skip: 80 });
    });

    it('counts products with exactly the query it lists them with', async () => {
        find.mockResolvedValue([{ _id: 's1' }]);
        count.mockResolvedValue(249);

        await listAllProducts({ region: '4ª Região', state: 'SP' });
        await expect(countProducts({ region: '4ª Região', state: 'SP' })).resolves.toBe(249);

        const [listFilter] = (find as Mock).mock.calls[1];
        const [countFilter] = (count as Mock).mock.calls[0];
        expect(countFilter).toEqual(listFilter);
    });

    it('counts no products when no shop matches, without asking for them', async () => {
        find.mockResolvedValueOnce([]);

        await expect(countProducts({ city: 'Cidade Sem Loja' })).resolves.toBe(0);
        expect(count).not.toHaveBeenCalled();
    });

    it('counts stores with exactly the query it lists them with', async () => {
        find.mockResolvedValue([]);
        count.mockResolvedValue(57);

        await listStores({ region: '4ª Região', category: 'Moda' });
        await expect(countStores({ region: '4ª Região', category: 'Moda' })).resolves.toBe(57);

        expect((count as Mock).mock.calls[0][0]).toEqual((find as Mock).mock.calls[0][0]);
    });
});
