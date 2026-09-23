import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuthStore } from './store';
import * as firebaseAuth from 'firebase/auth';
import * as usersService from '@/features/users/services';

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

// User profiles now live in MongoDB, accessed via server actions.
vi.mock('@/features/users/services', () => ({
    getUserProfile: vi.fn(),
    createUserProfile: vi.fn(),
    updateUserProfile: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
    auth: {},
}));

vi.mock('@/lib/analytics/tracker', () => ({
    analyticsTracker: new Proxy({}, { get: () => vi.fn() }),
}));

describe('Auth Store - SignUp', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Sign-up mints the server session cookie (POST /api/auth/session)
        // before creating the profile, because the profile service authorizes
        // the caller against that cookie.
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }));
        useAuthStore.setState({
            user: null,
            profile: null,
            loading: false,
            error: null,
        });
    });

    it('should successfully sign up a user', async () => {
        const mockUser = {
            uid: 'test-uid',
            email: 'test@example.com',
            getIdToken: vi.fn().mockResolvedValue('token'),
        };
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
        vi.mocked(usersService.createUserProfile).mockResolvedValue({
            uid: 'test-uid',
            email: signUpData.email,
            displayName: signUpData.displayName,
            role: 'membro',
            region: signUpData.region,
            interests: [],
            badges: [],
            profileComplete: true,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as any);

        const store = useAuthStore.getState();
        await store.signUp(signUpData);

        expect(firebaseAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
            expect.anything(),
            signUpData.email,
            signUpData.password
        );
        expect(firebaseAuth.updateProfile).toHaveBeenCalledWith(
            mockUser,
            { displayName: signUpData.displayName }
        );
        expect(usersService.createUserProfile).toHaveBeenCalledWith(
            'test-uid',
            expect.objectContaining({
                email: signUpData.email,
                displayName: signUpData.displayName,
                region: signUpData.region,
                nucleo_local: signUpData.nucleo_local,
                profileComplete: true,
                authProvider: 'email',
            })
        );
        // Token is refreshed so the freshly-set role custom claim is available.
        expect(mockUser.getIdToken).toHaveBeenCalledWith(true);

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

    it('should handle profile creation error', async () => {
        const mockUser = {
            uid: 'test-uid',
            email: 'test@example.com',
            getIdToken: vi.fn().mockResolvedValue('token'),
        };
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
        vi.mocked(usersService.createUserProfile).mockRejectedValue(new Error(errorMessage));

        const store = useAuthStore.getState();

        await expect(store.signUp(signUpData)).rejects.toThrow(errorMessage);

        const updatedStore = useAuthStore.getState();
        expect(updatedStore.loading).toBe(false);
        expect(updatedStore.error).toBe(errorMessage);
    });
});
