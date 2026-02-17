import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuthStore } from './store';
import { signInWithPopup, UserCredential, User } from 'firebase/auth';
import { getDoc, setDoc, DocumentSnapshot } from 'firebase/firestore';
import type { UserProfile } from '@/types';

// Mock firebase/auth
vi.mock('firebase/auth', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual as object,
    getAuth: vi.fn(),
    signInWithPopup: vi.fn(),
    GoogleAuthProvider: vi.fn(),
    onAuthStateChanged: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    updateProfile: vi.fn(),
  };
});

// Mock firebase/firestore
vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual as object,
    getFirestore: vi.fn(),
    doc: vi.fn(() => 'mock-doc-ref'),
    getDoc: vi.fn(),
    setDoc: vi.fn(),
    serverTimestamp: vi.fn(() => 'mock-timestamp'),
  };
});

// Mock @/lib/firebase
vi.mock('@/lib/firebase', () => ({
  auth: {},
  db: {},
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      profile: null,
      loading: false,
      error: null,
      initialized: false,
    });
  });

  describe('signInWithGoogle', () => {
    it('should login successfully with existing profile', async () => {
        const mockUser: Partial<User> = {
            uid: '123',
            email: 'test@example.com',
            displayName: 'Test User',
            photoURL: 'http://example.com/photo.jpg'
        };
        const mockProfile: UserProfile = {
            uid: '123',
            role: 'member',
            email: 'test@example.com',
            displayName: 'Test User',
            photoURL: 'http://example.com/photo.jpg',
            region: 'Sudeste',
            nucleo_local: '',
            badges: [],
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser as User } as UserCredential);

        // Mock getDoc for existing profile
        const mockDocSnapshot = {
            exists: () => true,
            data: () => mockProfile,
        } as unknown as DocumentSnapshot;
        vi.mocked(getDoc).mockResolvedValue(mockDocSnapshot);

        // Store initial state to verify loading is set
        const signInPromise = useAuthStore.getState().signInWithGoogle();
        
        // Verify loading is set to true at start
        expect(useAuthStore.getState().loading).toBe(true);
        
        await signInPromise;

        expect(useAuthStore.getState().user).toEqual(mockUser);
        expect(useAuthStore.getState().profile).toEqual(mockProfile);
        expect(useAuthStore.getState().loading).toBe(false);
        expect(useAuthStore.getState().error).toBe(null);

        // Ensure setDoc was NOT called (profile already exists)
        expect(setDoc).not.toHaveBeenCalled();
    });

    it('should create a new profile if one does not exist', async () => {
        const mockUser: Partial<User> = {
            uid: 'new123',
            email: 'new@example.com',
            displayName: 'New User',
            photoURL: 'http://example.com/new.jpg'
        };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser as User } as UserCredential);

        // Mock getDoc for non-existing profile
        const mockDocSnapshot = {
            exists: () => false,
        } as unknown as DocumentSnapshot;
        vi.mocked(getDoc).mockResolvedValue(mockDocSnapshot);

        // Store initial state to verify loading is set
        const signInPromise = useAuthStore.getState().signInWithGoogle();
        
        // Verify loading is set to true at start
        expect(useAuthStore.getState().loading).toBe(true);
        
        await signInPromise;

        const state = useAuthStore.getState();
        expect(state.user).toEqual(mockUser);
        expect(state.profile).toMatchObject({
            uid: mockUser.uid,
            email: mockUser.email,
            displayName: mockUser.displayName,
            photoURL: mockUser.photoURL,
            role: 'member',
            region: 'Sudeste',
            nucleo_local: '',
            badges: [],
        });
        // Verify timestamps are present
        expect(state.profile?.createdAt).toBeDefined();
        expect(state.profile?.updatedAt).toBeDefined();
        expect(state.loading).toBe(false);
        expect(state.error).toBe(null);

        // Ensure setDoc WAS called to create profile
        expect(setDoc).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                email: mockUser.email,
                displayName: mockUser.displayName,
                photoURL: mockUser.photoURL,
                role: 'member',
                region: 'Sudeste',
                nucleo_local: '',
                badges: [],
                createdAt: 'mock-timestamp',
                updatedAt: 'mock-timestamp',
            })
        );
    });

    it('should handle errors during login', async () => {
        const error = new Error('Popup closed');
        vi.mocked(signInWithPopup).mockRejectedValue(error);

        // Store initial state to verify loading is set
        const signInPromise = useAuthStore.getState().signInWithGoogle();
        
        // Verify loading is set to true at start
        expect(useAuthStore.getState().loading).toBe(true);

        await expect(signInPromise).rejects.toThrow('Popup closed');

        expect(useAuthStore.getState().loading).toBe(false);
        expect(useAuthStore.getState().error).toBe('Popup closed');
        expect(useAuthStore.getState().user).toBe(null);
    });

    it('should handle unknown errors during login', async () => {
        const error = "Unknown error";
        vi.mocked(signInWithPopup).mockRejectedValue(error);

        try {
            await useAuthStore.getState().signInWithGoogle();
        } catch (e) {
            // Ignore the re-thrown error
        }

        expect(useAuthStore.getState().loading).toBe(false);
        expect(useAuthStore.getState().error).toBe("Erro ao fazer login com Google");
        expect(useAuthStore.getState().user).toBe(null);
    });

    it('should create a new profile with fallback values if user details are missing', async () => {
        const mockUser: Partial<User> = { uid: 'missingDetails', email: null, displayName: null, photoURL: null };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser as User } as UserCredential);

        // Mock getDoc for non-existing profile
         const mockDocSnapshot = {
            exists: () => false,
        } as unknown as DocumentSnapshot;
        vi.mocked(getDoc).mockResolvedValue(mockDocSnapshot);

        await useAuthStore.getState().signInWithGoogle();

        const state = useAuthStore.getState();
        expect(state.profile).toMatchObject({
            uid: mockUser.uid,
            email: "",
            displayName: "",
            photoURL: "",
            role: 'member',
            region: 'Sudeste',
            nucleo_local: '',
            badges: [],
        });
        // Verify timestamps are present
        expect(state.profile?.createdAt).toBeDefined();
        expect(state.profile?.updatedAt).toBeDefined();

         expect(setDoc).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                email: "",
                displayName: "",
                photoURL: "",
                role: 'member',
                region: 'Sudeste',
                nucleo_local: '',
                badges: [],
                createdAt: 'mock-timestamp',
                updatedAt: 'mock-timestamp',
            })
        );
    });
  });
});
