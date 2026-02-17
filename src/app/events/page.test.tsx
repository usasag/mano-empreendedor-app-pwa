import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EventsPage from './page';
import { toaster } from '@/components/ui/toaster';
import { vi, describe, it, expect } from 'vitest';

// Mock toaster
vi.mock('@/components/ui/toaster', () => ({
  toaster: {
    success: vi.fn(),
  },
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    create: (Component: any) => (props: any) => <Component {...props} />,
    div: (props: any) => <div {...props} />,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock NativeSelect components as they use Chakra UI which might be complex to test without full setup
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

// Mock Chakra UI components to avoid context issues if any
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
    Badge: ({ children }: any) => <span>{children}</span>,
    Icon: () => <span data-testid="icon" />,
  };
});

describe('EventsPage', () => {
  it('renders correctly', () => {
    render(<EventsPage />);
    expect(screen.getAllByText('Eventos e Encontros')[0]).toBeDefined();
    expect(screen.getAllByText('Workshop de Gestão Financeira')[0]).toBeDefined();
  });

  it('filters events', async () => {
    render(<EventsPage />);
    const searchInputs = screen.getAllByPlaceholderText('Buscar eventos...');

    // Handle potential duplication in test env
    fireEvent.change(searchInputs[0], { target: { value: 'Workshop' } });
    if (searchInputs.length > 1) {
        fireEvent.change(searchInputs[1], { target: { value: 'Workshop' } });
    }

    await waitFor(() => {
        expect(screen.queryByText('Feira de Artesanato Regional')).toBeNull();
    });
    expect(screen.getAllByText('Workshop de Gestão Financeira')[0]).toBeDefined();
  });

  it('registers for an event', () => {
    render(<EventsPage />);
    const registerButtons = screen.getAllByText('Inscrever-se');
    fireEvent.click(registerButtons[0]);

    expect(toaster.success).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Inscrição realizada!',
    }));
  });
});
