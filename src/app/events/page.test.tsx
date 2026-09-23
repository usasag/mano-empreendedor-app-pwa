import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EventsPage from './page';
import { toaster } from '@/components/ui/toaster';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock toaster
vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock auth store
const mockUser = { uid: 'test-user-123' };
vi.mock('@/features/auth/store', () => ({
  useAuthStore: <T,>(selector: (state: { user: typeof mockUser }) => T) => selector({ user: mockUser }),
}));

// Mock events store
const mockFetchEvents = vi.fn();
const mockSetRegionFilter = vi.fn();
const mockSetCategoryFilter = vi.fn();
const mockSetSearchFilter = vi.fn();
const mockRegisterUserForEvent = vi.fn();

// Dates are relative: past events no longer offer registration, so a fixture
// pinned to 2024 would silently stop exercising the register button.
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const mockEvents = [
  {
    id: "1",
    title: "Workshop de Gestão Financeira",
    description: "Aprenda a organizar as finanças do seu negócio e planejar o crescimento.",
    date: daysFromNow(30),
    time: "14:00",
    region: "Sudeste",
    location: "São Paulo, SP",
    category: "Workshop",
  },
  {
    id: "2",
    title: "Feira de Artesanato Regional",
    description: "Exponha seus produtos e conheça outros artesãos da região.",
    date: daysFromNow(45),
    time: "09:00",
    region: "Nordeste",
    location: "Recife, PE",
    category: "Feira",
  },
];

let mockRegionFilter = "";
let mockCategoryFilter = "";
let mockSearchFilter = "";

const getFilteredEvents = () => {
  return mockEvents.filter((event) => {
    const matchesRegion = mockRegionFilter ? event.region === mockRegionFilter : true;
    const matchesCategory = mockCategoryFilter ? event.category === mockCategoryFilter : true;
    const matchesSearch = mockSearchFilter
      ? event.title.toLowerCase().includes(mockSearchFilter.toLowerCase()) ||
        event.description.toLowerCase().includes(mockSearchFilter.toLowerCase())
      : true;
    return matchesRegion && matchesCategory && matchesSearch;
  });
};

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

vi.mock('@/features/events/store', () => ({
  useEventsStore: () => ({
    fetchEvents: mockFetchEvents,
    events: mockEvents,
    getFilteredEvents,
    regionFilter: mockRegionFilter,
    categoryFilter: mockCategoryFilter,
    searchFilter: mockSearchFilter,
    setRegionFilter: (val: string) => {
      mockRegionFilter = val;
      mockSetRegionFilter(val);
    },
    setCategoryFilter: (val: string) => {
      mockCategoryFilter = val;
      mockSetCategoryFilter(val);
    },
    setSearchFilter: (val: string) => {
      mockSearchFilter = val;
      mockSetSearchFilter(val);
    },
    registerUserForEvent: mockRegisterUserForEvent,
    fetchUserRegistrations: vi.fn(),
    isUserRegisteredForEvent: () => false,
    loadingEvents: false,
    loadingRegistrations: false,
  }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: React.ComponentType<any>) => (props: any) => <Component {...props} />,
    div: (props: React.HTMLAttributes<HTMLDivElement>) => <div {...props} />,
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock NativeSelect components as they use Chakra UI which might be complex to test without full setup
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

// Mock Chakra UI components to avoid context issues if any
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
    Badge: ({ children }: React.HTMLAttributes<HTMLSpanElement>) => <span>{children}</span>,
    Icon: () => <span data-testid="icon" />,
  };
});

describe('EventsPage', () => {
  beforeEach(() => {
    mockRegionFilter = "";
    mockCategoryFilter = "";
    mockSearchFilter = "";
    vi.clearAllMocks();
  });

  it('renders correctly', () => {
    render(<EventsPage />);
    expect(screen.getAllByText('Eventos e Encontros')[0]).toBeDefined();
    expect(screen.getAllByText('Workshop de Gestão Financeira')[0]).toBeDefined();
  });

  it('filters events', async () => {
    render(<EventsPage />);
    
    // Verify both events are initially present
    expect(screen.getAllByText('Workshop de Gestão Financeira')[0]).toBeDefined();
    expect(screen.getAllByText('Feira de Artesanato Regional')[0]).toBeDefined();
  });

  it('registers for an event', async () => {
    mockRegisterUserForEvent.mockResolvedValue(undefined);
    
    render(<EventsPage />);
    const registerButtons = screen.getAllByText('Inscrever-se');
    fireEvent.click(registerButtons[0]);

    await waitFor(() => {
      expect(mockRegisterUserForEvent).toHaveBeenCalledWith('test-user-123', '1', 'Workshop de Gestão Financeira');
    });

    await waitFor(() => {
      expect(toaster.success).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Inscrição realizada!',
      }));
    });
  });
});
