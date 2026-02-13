import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuthStore } from './store';
import { signInWithPopup } from 'firebase/auth';
import { getDoc, setDoc } from 'firebase/firestore';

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
        const mockUser = { uid: '123', email: 'test@example.com', displayName: 'Test User', photoURL: 'http://example.com/photo.jpg' };
        const mockProfile = { uid: '123', role: 'member', ...mockUser };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser } as any);

        // Mock getDoc for existing profile
        vi.mocked(getDoc).mockResolvedValue({
            exists: () => true,
            data: () => mockProfile,
        } as any);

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
        const mockUser = { uid: 'new123', email: 'new@example.com', displayName: 'New User', photoURL: 'http://example.com/new.jpg' };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser } as any);

        // Mock getDoc for non-existing profile
        vi.mocked(getDoc).mockResolvedValue({
            exists: () => false,
        } as any);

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

    it('should create a new profile with fallback values if user details are missing', async () => {
        const mockUser = { uid: 'missingDetails', email: null, displayName: null, photoURL: null };

        // Mock signInWithPopup
        vi.mocked(signInWithPopup).mockResolvedValue({ user: mockUser } as any);

        // Mock getDoc for non-existing profile
        vi.mocked(getDoc).mockResolvedValue({
            exists: () => false,
        } as any);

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
