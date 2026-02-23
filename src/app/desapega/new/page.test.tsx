import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import NewDesapegaItemPage from './page';
import { toaster } from '@/components/ui/toaster';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock auth store
const mockProfile = {
  uid: 'test-uid',
  displayName: 'Test User',
  photoURL: 'test-photo.jpg',
  phone: '123456789',
  region: 'Test Region',
  nucleo_local: 'Test Nucleo',
  state: 'SP',
  stateName: 'São Paulo',
  city: 'São Paulo',
};

vi.mock('@/features/auth/store', () => ({
  useAuthStore: () => ({
    profile: mockProfile,
  }),
}));

// Mock desapega services
vi.mock('@/features/desapega/services', () => ({
  createDesapegaItem: vi.fn(),
}));

// Mock color mode
vi.mock('@/components/ui/color-mode', () => ({
  useColorMode: () => ({
    colorMode: 'light',
  }),
}));

// Mock toaster
vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: any) => (props: any) => <Component {...props} />,
    div: (props: any) => <div {...props} />,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock Chakra UI components
vi.mock('@chakra-ui/react', async () => {
    const actual = await vi.importActual('@chakra-ui/react');
    return {
      ...actual,
      Box: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      Flex: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      Text: ({ children, ...props }: any) => <span {...props}>{children}</span>,
      // Mock Button to capture bg prop
      Button: ({ children, onClick, bg, ...props }: any) => (
        <button onClick={onClick} data-bg={bg} {...props}>
          {children}
        </button>
      ),
      Input: (props: any) => <input {...props} />,
      Textarea: (props: any) => <textarea {...props} />,
      Image: (props: any) => <img {...props} />,
      Icon: () => <span data-testid="icon" />,
    };
  });

describe('NewDesapegaItemPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with correct gradient on submit button', () => {
    render(<NewDesapegaItemPage />);

    const submitButton = screen.getByText('Publicar Anúncio');
    expect(submitButton).toBeDefined();

    // Check if the bg prop contains the correct variables
    const bg = submitButton.getAttribute('data-bg');
    expect(bg).toContain('var(--chakra-colors-brand-secondary)');
    expect(bg).toContain('var(--chakra-colors-brand-secondary-dark)');
    expect(bg).toContain('linear-gradient');
  });
});
