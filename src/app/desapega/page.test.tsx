import { render, screen, waitFor } from '@testing-library/react';
import DesapegaPage from './page';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock dependencies
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock('@/features/auth/store', () => ({
  useAuthStore: () => ({
    profile: {
      uid: '123',
      displayName: 'Test User',
      photoURL: 'test.jpg',
      region: 'Norte',
      state: 'AM',
      stateName: 'Amazonas',
      city: 'Manaus',
    },
  }),
}));

vi.mock('@/features/desapega/services', () => ({
  listDesapegaItems: vi.fn().mockResolvedValue([
    {
      id: '1',
      title: 'Item 1',
      description: 'Desc 1',
      price: 100,
      city: 'Manaus',
      state: 'AM',
      images: ['img1.jpg'],
      condition: 'novo',
    },
  ]),
  getChatGroupsByRegion: vi.fn().mockResolvedValue([
    {
      id: 'group1',
      name: 'Group 1',
      city: 'Manaus',
      state: 'AM',
      memberCount: 10,
    },
  ]),
  getOrCreateChatGroup: vi.fn(),
  joinChatGroup: vi.fn(),
}));

vi.mock('@/lib/ibge', () => ({
  fetchStates: vi.fn().mockResolvedValue([
    { id: 11, sigla: 'RO', nome: 'Rondônia' },
  ]),
  fetchCitiesByState: vi.fn().mockResolvedValue([
    { id: 1100015, nome: "Alta Floresta D'Oeste" },
  ]),
}));

vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/components/ui/color-mode', () => ({
  useColorMode: () => ({
    colorMode: 'light',
  }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: any) => (props: any) => <Component {...props} data-testid="motion-component" />,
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
      Button: ({ children, onClick, ...props }: any) => <button onClick={onClick} {...props}>{children}</button>,
      Image: (props: any) => <img {...props} />,
      Icon: () => <span data-testid="icon" />,
    };
});

describe('DesapegaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly', async () => {
    render(<DesapegaPage />);

    // Check if the title is rendered
    expect(screen.getByText('Bazar do Desapego')).toBeDefined();

    // Check if items are loaded (mocked)
    await waitFor(() => {
      expect(screen.getByText('Item 1')).toBeDefined();
    });
  });
});
