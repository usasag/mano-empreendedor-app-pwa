import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuthStore } from './store';
import * as firebaseAuth from 'firebase/auth';
import * as firebaseFirestore from 'firebase/firestore';

// Mock Firebase modules
vi.mock('firebase/auth', async () => {
    return {
        getAuth: vi.fn(),
        createUserWithEmailAndPassword: vi.fn(),
        updateProfile: vi.fn(),
        onAuthStateChanged: vi.fn(),
        GoogleAuthProvider: vi.fn(),
        signInWithEmailAndPassword: vi.fn(),
        signInWithPopup: vi.fn(),
        signOut: vi.fn(),
        sendPasswordResetEmail: vi.fn(),
    };
});

vi.mock('firebase/firestore', async () => {
    return {
        getFirestore: vi.fn(),
        doc: vi.fn(),
        setDoc: vi.fn(),
        getDoc: vi.fn(),
        updateDoc: vi.fn(),
        serverTimestamp: vi.fn(),
    };
});

// Mock the initialized firebase app
vi.mock('@/lib/firebase', () => ({
    auth: {},
    db: {},
}));

describe('Auth Store - SignUp', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useAuthStore.setState({
            user: null,
            profile: null,
            loading: false,
            error: null
        });
    });

    it('should successfully sign up a user', async () => {
        const mockUser = { uid: 'test-uid', email: 'test@example.com' };
        const signUpData = {
            email: 'test@example.com',
            password: 'password123',
            displayName: 'Test User',
            phone: '11999998888',
            region: '1ª Região' as const,
            nucleo_local: 'Test Nucleo',
            interests: [],
        };

        // Mock implementation
        vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockResolvedValue({
            user: mockUser as any,
            providerId: 'password',
            operationType: 'signIn',
        });

        vi.mocked(firebaseAuth.updateProfile).mockResolvedValue(undefined);
        vi.mocked(firebaseFirestore.setDoc).mockResolvedValue(undefined);
        vi.mocked(firebaseFirestore.doc).mockReturnValue({} as any);

        const store = useAuthStore.getState();
        await store.signUp(signUpData);

        // Verify Firebase calls
        expect(firebaseAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
            expect.anything(),
            signUpData.email,
            signUpData.password
        );

        expect(firebaseAuth.updateProfile).toHaveBeenCalledWith(
            mockUser,
            { displayName: signUpData.displayName }
        );

        expect(firebaseFirestore.setDoc).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                email: signUpData.email,
                displayName: signUpData.displayName,
                region: signUpData.region,
                nucleo_local: signUpData.nucleo_local,
                role: 'membro',
            })
        );

        // Verify store state
        const updatedStore = useAuthStore.getState();
        expect(updatedStore.user).toEqual(mockUser);
        expect(updatedStore.profile).toEqual(expect.objectContaining({
            uid: mockUser.uid,
            email: signUpData.email,
            displayName: signUpData.displayName,
        }));
        expect(updatedStore.loading).toBe(false);
        expect(updatedStore.error).toBeNull();
    });

    it('should handle sign up error', async () => {
        const signUpData = {
            email: 'test@example.com',
            password: 'password123',
            displayName: 'Test User',
            phone: '11999998888',
            region: '1ª Região' as const,
            nucleo_local: 'Test Nucleo',
            interests: [],
        };

        const errorMessage = 'Email already in use';
        vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockRejectedValue(new Error(errorMessage));

        const store = useAuthStore.getState();

        await expect(store.signUp(signUpData)).rejects.toThrow(errorMessage);

        const updatedStore = useAuthStore.getState();
        expect(updatedStore.loading).toBe(false);
        expect(updatedStore.error).toBe(errorMessage);
        expect(updatedStore.user).toBeNull();
    });

    it('should handle firestore error during profile creation', async () => {
        const mockUser = { uid: 'test-uid', email: 'test@example.com' };
        const signUpData = {
            email: 'test@example.com',
            password: 'password123',
            displayName: 'Test User',
            phone: '11999998888',
            region: '1ª Região' as const,
            nucleo_local: 'Test Nucleo',
            interests: [],
        };

        vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockResolvedValue({
            user: mockUser as any,
            providerId: 'password',
            operationType: 'signIn',
        });

        vi.mocked(firebaseAuth.updateProfile).mockResolvedValue(undefined);

        const errorMessage = 'Database error';
        vi.mocked(firebaseFirestore.setDoc).mockRejectedValue(new Error(errorMessage));

        const store = useAuthStore.getState();

        await expect(store.signUp(signUpData)).rejects.toThrow(errorMessage);

        const updatedStore = useAuthStore.getState();
        expect(updatedStore.loading).toBe(false);
        expect(updatedStore.error).toBe(errorMessage);
        // Note: The user might still be set in firebase auth, but our store handles the error
        // and sets loading false/error message. The user state in store depends on implementation detail
        // currently `signUp` doesn't revert auth creation on firestore failure, but it throws.
    });
});
