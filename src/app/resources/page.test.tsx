import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ResourcesPage from './page';
import { toaster } from '@/components/ui/toaster';
import { vi, describe, it, expect, beforeEach } from 'vitest';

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

// Create a mock store state
let mockStoreState = {
  filteredResources: [...mockResources],
  loadingResources: false,
  selectedCategory: '',
  searchTerm: '',
};

// Mock the resources store
vi.mock('@/features/resources/store', () => ({
  useResourcesStore: vi.fn(() => ({
    ...mockStoreState,
    fetchResources: vi.fn(),
    setCategory: vi.fn(async (category: string) => {
      mockStoreState.selectedCategory = category;
      mockStoreState.filteredResources = category 
        ? mockResources.filter(r => r.category === category)
        : [...mockResources];
    }),
    setSearchTerm: vi.fn(async (term: string) => {
      mockStoreState.searchTerm = term;
      mockStoreState.filteredResources = mockResources.filter(r => 
        r.title.toLowerCase().includes(term.toLowerCase()) ||
        r.description.toLowerCase().includes(term.toLowerCase())
      );
    }),
  })),
}));

// Mock toaster
vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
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

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: any) => (props: any) => <Component {...props} />,
    div: (props: any) => <div {...props} />,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock NativeSelect components
vi.mock('@/components/ui/native-select', () => ({
  NativeSelectRoot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  NativeSelectField: (props: any) => (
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
      Box: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      Flex: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      Text: ({ children, ...props }: any) => <span {...props}>{children}</span>,
      SimpleGrid: ({ children, ...props }: any) => <div {...props}>{children}</div>,
      Button: ({ children, onClick, ...props }: any) => <button onClick={onClick} {...props}>{children}</button>,
      Input: (props: any) => <input {...props} />,
      Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
      Icon: () => <span data-testid="icon" />,
    };
  });

describe('ResourcesPage', () => {
  beforeEach(() => {
    mockCategoryFilter = "";
    mockSearchFilter = "";
    vi.clearAllMocks();
    // Reset store state before each test
    mockStoreState = {
      filteredResources: [...mockResources],
      loadingResources: false,
      selectedCategory: '',
      searchTerm: '',
    };
  });

  it('renders correctly', () => {
    render(<ResourcesPage />);
    expect(screen.getAllByText('Recursos Gratuitos')[0]).toBeDefined();
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
  });

  it('filters resources', () => {
    render(<ResourcesPage />);
    
    // Verify all resources are displayed initially
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
    expect(screen.getAllByText('Planilha de Fluxo de Caixa')[0]).toBeDefined();
    expect(screen.getAllByText('Script de Vendas por WhatsApp')[0]).toBeDefined();
  });

  it('downloads a resource', async () => {
    mockDownloadResourceById.mockResolvedValue(undefined);
    
    render(<ResourcesPage />);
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
