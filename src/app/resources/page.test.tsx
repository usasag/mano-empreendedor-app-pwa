import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ResourcesPage from './page';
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
  it('renders correctly', () => {
    render(<ResourcesPage />);
    expect(screen.getAllByText('Recursos Gratuitos')[0]).toBeDefined();
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
  });

  it('filters resources', async () => {
    render(<ResourcesPage />);
    const searchInputs = screen.getAllByPlaceholderText('Buscar recursos...');

    // Handle potential duplication
    fireEvent.change(searchInputs[0], { target: { value: 'Plano' } });
    if (searchInputs.length > 1) {
        fireEvent.change(searchInputs[1], { target: { value: 'Plano' } });
    }

    await waitFor(() => {
        expect(screen.queryByText('Script de Vendas por WhatsApp')).toBeNull();
    });
    // Check if filtered items are present
    expect(screen.getAllByText('Modelo de Plano de Negócios')[0]).toBeDefined();
  });

  it('downloads a resource', () => {
    render(<ResourcesPage />);
    const downloadButtons = screen.getAllByText('Baixar Agora');
    fireEvent.click(downloadButtons[0]);

    expect(toaster.success).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Download iniciado!',
    }));
  });
});
