import { render, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import DesapegaPage from './page';
import * as services from '@/features/desapega/services';
import { toaster } from '@/components/ui/toaster';
import { Provider } from '@/components/ui/provider';

// Mock modules
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/features/auth/store', () => ({
  useAuthStore: () => ({
    profile: { region: 'Norte', state: 'RO', city: 'Porto Velho' },
  }),
}));

vi.mock('@/features/desapega/services', () => ({
  listDesapegaItems: vi.fn(),
  getChatGroupsByRegion: vi.fn(),
  getOrCreateChatGroup: vi.fn(),
  joinChatGroup: vi.fn(),
}));

vi.mock('@/lib/ibge', () => ({
  fetchStates: vi.fn().mockResolvedValue([]),
  fetchCitiesByState: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

// We don't mock color-mode here because we are using the Provider which uses it.
// However, if it causes issues, we might need to look into it.
// Actually, `useColorMode` is used in the component, so we should mock it if we don't want the real one.
// But Provider provides it.
// Let's try mocking useColorMode just to be safe and simple, and NOT use the real Provider if possible,
// OR use the real Provider and NOT mock useColorMode.
// The previous failure was "useContext returned undefined", which means we need the Provider.

// If we use the real Provider, we might run into issues with `window.matchMedia` etc in JSDOM.
// Let's mock matchMedia.

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});


// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: any) => Component,
    div: (props: any) => <div {...props} />,
  },
}));

describe('DesapegaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logs error to console when listDesapegaItems fails', async () => {
    // Arrange
    const error = new Error('Fetch failed');
    vi.mocked(services.listDesapegaItems).mockRejectedValue(error);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Act
    render(
      <Provider>
        <DesapegaPage />
      </Provider>
    );

    // Assert
    // We wait for toaster.error to be called as a signal that the catch block was executed
    await waitFor(() => {
        expect(toaster.error).toHaveBeenCalledWith({ title: "Erro ao carregar dados" });
    });

    expect(consoleSpy).toHaveBeenCalledWith('[desapega]', 'Error loading desapega data:', error);

    consoleSpy.mockRestore();
  });
});
