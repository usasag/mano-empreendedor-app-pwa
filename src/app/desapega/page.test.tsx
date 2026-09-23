import { render, screen, waitFor } from '@testing-library/react';
import DesapegaPage from './page';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { messages } from '@/lib/i18n/messages';

vi.mock('@/lib/i18n/LanguageProvider', () => ({
  useLanguage: () => ({
    locale: 'pt-BR' as const,
    t: (key: string, variables?: Record<string, string | number>) => {
      const parts = key.split('.');
      let current: unknown = messages['pt-BR'];
      for (const part of parts) {
        if (!current || typeof current !== 'object') return key;
        current = (current as Record<string, unknown>)[part];
      }
      if (typeof current !== 'string') return key;
      let result = current;
      if (variables) {
        Object.entries(variables).forEach(([k, v]) => {
          result = result.replace(`{${k}}`, String(v));
        });
      }
      return result;
    },
    setLocale: vi.fn(),
  }),
}));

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
    create: (Component: React.ComponentType<any>) => (props: any) => <Component {...props} data-testid="motion-component" />,
    div: (props: React.HTMLAttributes<HTMLDivElement>) => <div {...props} />,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock Chakra UI components
vi.mock('@chakra-ui/react', async () => {
    const actual = await vi.importActual('@chakra-ui/react');
    return {
      ...actual,
      Box: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      Flex: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      SimpleGrid: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      Text: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span {...props}>{children}</span>,
      Button: ({ children, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button onClick={onClick} {...props}>{children}</button>,
      Image: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img alt={props.alt || ""} {...props} />,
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
