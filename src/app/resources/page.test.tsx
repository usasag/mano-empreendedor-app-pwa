import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ResourcesPage from './page';
import { toaster } from '@/components/ui/toaster';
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

// Mock resources store
const mockFetchResources = vi.fn();
const mockSetCategoryFilter = vi.fn();
const mockSetSearchFilter = vi.fn();
const mockDownloadResourceById = vi.fn();

const mockResources = [
  {
    id: "1",
    title: "Modelo de Plano de Negócios",
    description: "Estrutura completa para você planejar seu novo empreendimento.",
    category: "Gestão",
    type: "DOC",
  },
  {
    id: "2",
    title: "Planilha de Fluxo de Caixa",
    description: "Controle as entradas e saídas do seu negócio com facilidade.",
    category: "Finanças",
    type: "XLS",
  },
  {
    id: "6",
    title: "Script de Vendas por WhatsApp",
    description: "Modelos de mensagens para converter clientes.",
    category: "Vendas",
    type: "PDF",
  },
];

let mockCategoryFilter = "";
let mockSearchFilter = "";

const getFilteredResources = () => {
  return mockResources.filter((resource) => {
    const matchesCategory = mockCategoryFilter ? resource.category === mockCategoryFilter : true;
    const matchesSearch = mockSearchFilter
      ? resource.title.toLowerCase().includes(mockSearchFilter.toLowerCase()) ||
        resource.description.toLowerCase().includes(mockSearchFilter.toLowerCase())
      : true;
    return matchesCategory && matchesSearch;
  });
};

vi.mock('@/features/resources/store', () => ({
  useResourcesStore: () => ({
    fetchResources: mockFetchResources,
    getFilteredResources,
    categoryFilter: mockCategoryFilter,
    searchFilter: mockSearchFilter,
    setCategoryFilter: (val: string) => {
      mockCategoryFilter = val;
      mockSetCategoryFilter(val);
    },
    setSearchFilter: (val: string) => {
      mockSearchFilter = val;
      mockSetSearchFilter(val);
    },
    downloadResourceById: mockDownloadResourceById,
  }),
}));

vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// The page reads `profile` to decide whether adminOnly tutorials are visible.
vi.mock('@/features/auth/store', () => ({
  useAuthStore: (selector: (s: { profile: null }) => unknown) =>
    selector({ profile: null }),
}));

// Tutorials/platforms are server actions (MongoDB) — stub them out so the page
// mounts without touching the network.
vi.mock('@/features/tutorials/services', () => ({
  listTutorials: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/features/platforms/services', () => ({
  listPlatforms: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/features/tutorials/components', () => ({
  TutorialList: () => <div data-testid="tutorial-list" />,
  TutorialPlayer: () => <div data-testid="tutorial-player" />,
}));
vi.mock('@/features/platforms/components', () => ({
  PlatformList: () => <div data-testid="platform-list" />,
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: React.ComponentType<any>) => (props: any) => <Component {...props} />,
    div: (props: React.HTMLAttributes<HTMLDivElement>) => <div {...props} />,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock NativeSelect components
vi.mock('@/components/ui/native-select', () => ({
  NativeSelectRoot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  NativeSelectField: (props: React.SelectHTMLAttributes<HTMLSelectElement> & { items?: string[]; placeholder?: string }) => (
    <select
      data-testid="select"
      onChange={props.onChange}
      value={props.value}
    >
      <option value="">{props.placeholder}</option>
      {props.items?.map((item: string) => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>
  ),
}));

// Mock Chakra UI components
vi.mock('@chakra-ui/react', async () => {
    const actual = await vi.importActual('@chakra-ui/react');
    return {
      ...actual,
      Box: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      Flex: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      Text: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span {...props}>{children}</span>,
      SimpleGrid: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
      Button: ({ children, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button onClick={onClick} {...props}>{children}</button>,
      Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
      Badge: ({ children }: React.HTMLAttributes<HTMLSpanElement>) => <span data-testid="badge">{children}</span>,
      Icon: () => <span data-testid="icon" />,
      // The page mounts with loadingTutorials/loadingPlatforms = true, so a
      // Spinner always renders on first paint. The real one reads recipe
      // context and throws without a <ChakraProvider>.
      Spinner: () => <span data-testid="spinner" />,
    };
  });

describe('ResourcesPage', () => {
  beforeEach(() => {
    mockCategoryFilter = "";
    mockSearchFilter = "";
    vi.clearAllMocks();
  });

  // The page opens on the "Tutoriais" tab; resource cards only render once the
  // "Recursos" tab is selected.
  const openResourcesTab = () => {
    fireEvent.click(screen.getAllByText('Recursos')[0]);
  };

  it('renders correctly', () => {
    render(<ResourcesPage />);
    expect(screen.getAllByText('Recursos e Tutoriais')[0]).toBeDefined();

    openResourcesTab();
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
  });

  it('filters resources', () => {
    render(<ResourcesPage />);
    openResourcesTab();

    // Verify all resources are displayed initially
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
    expect(screen.getAllByText('Planilha de Fluxo de Caixa')[0]).toBeDefined();
    expect(screen.getAllByText('Script de Vendas por WhatsApp')[0]).toBeDefined();
  });

  it('downloads a resource', async () => {
    mockDownloadResourceById.mockResolvedValue(undefined);

    render(<ResourcesPage />);
    openResourcesTab();

    const downloadButtons = screen.getAllByText('Baixar Agora');
    fireEvent.click(downloadButtons[0]);

    await waitFor(() => {
      expect(mockDownloadResourceById).toHaveBeenCalledWith('1', 'Modelo de Plano de Negócios');
    });
    
    await waitFor(() => {
      expect(toaster.success).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Download iniciado!',
      }));
    });
  });
});
