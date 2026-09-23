import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import NewDesapegaItemPage from './page';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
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
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock("@/features/auth/store", () => ({
  useAuthStore: () => ({
    profile: {
      uid: "user123",
      displayName: "Test User",
      photoURL: "http://example.com/photo.jpg",
      phone: "1234567890",
      region: "Test Region",
      nucleo_local: "Test Nucleo",
      state: "SP",
      stateName: "São Paulo",
      city: "São Paulo",
    },
  }),
}));

vi.mock("@/features/desapega/services", () => ({
  createDesapegaItem: vi.fn(),
  updateDesapegaItem: vi.fn(),
}));

vi.mock("@/lib/storage/r2", () => ({
  uploadToR2: vi.fn().mockResolvedValue({ url: "https://cdn.example.com/desapega/x.jpg", key: "desapega/x.jpg" }),
  deleteFromR2: vi.fn(),
}));

vi.mock("@/lib/ibge", () => ({
  fetchStates: vi.fn().mockResolvedValue([]),
  fetchCitiesByState: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/components/ui/toaster", () => ({
  toaster: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/components/ui/color-mode", () => ({
  useColorMode: () => ({
    colorMode: "light",
  }),
}));

vi.mock("@/components/ui/native-select", () => ({
  NativeSelectRoot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  NativeSelectField: (props: React.SelectHTMLAttributes<HTMLSelectElement> & { items?: string[]; placeholder?: string }) => (
    <select {...props}>
      <option value="">{props.placeholder ?? ""}</option>
      {props.items?.map((item) => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>
  ),
}));

// Mock Chakra UI
vi.mock("@chakra-ui/react", async () => {
    return {
        Box: ({ children, onClick, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div onClick={onClick} {...props}>{children}</div>,
        Flex: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
        Text: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span {...props}>{children}</span>,
        Icon: () => <div data-testid="icon" />,
        Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
        Button: ({ children, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button onClick={onClick} {...props}>{children}</button>,
        Textarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...props} />,
        Image: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img alt={props.alt || ""} {...props} />,
    };
});

// Mock URL
const originalCreateObjectURL = global.URL.createObjectURL;
const originalRevokeObjectURL = global.URL.revokeObjectURL;

describe('NewDesapegaItemPage Memory Leak Check', () => {
  const mockCreateObjectURL = vi.fn();
  const mockRevokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    global.URL.createObjectURL = mockCreateObjectURL;
    global.URL.revokeObjectURL = mockRevokeObjectURL;

    // Mock return values
    mockCreateObjectURL.mockReturnValue("blob:http://localhost:3000/mock-uuid");
  });

  afterEach(() => {
    cleanup();
    global.URL.createObjectURL = originalCreateObjectURL;
    global.URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('revokes object URL when removing an image', async () => {
    render(<NewDesapegaItemPage />);

    // Trigger file input change
    const file = new File(['(⌐□_□)'], 'chucknorris.png', { type: 'image/png' });

    // Find input - it's hidden but we can query by type="file" or trigger change directly if we could find it
    // The input is hidden, so let's select by its hidden property or just querySelector
    // In React Testing Library, we can use container.querySelector
    const { container } = render(<NewDesapegaItemPage />);
    const input = container.querySelector('input[type="file"]');

    if (!input) throw new Error("File input not found");

    fireEvent.change(input, { target: { files: [file] } });

    // Expect createObjectURL to be called
    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);

    // Now remove the image
    // Find the remove button (the X icon wrapper)
    // The code renders X icon inside a Box with onClick.
    // It's the only clickable element inside the preview box probably.
    // Let's find by role button or just click the remove icon container.
    // The code uses `Box` with `onClick`. It doesn't have a role automatically.
    // We can add a test id or search for the X icon.
    // But let's try to find the remove button by verifying the image is there first.

    expect(screen.getAllByAltText('Imagem 1').length).toBeGreaterThan(0);
    const removeButton = screen.getByLabelText('Remover imagem 1');

    if (!removeButton) throw new Error("Remove button not found");

    fireEvent.click(removeButton);

    // Expect revokeObjectURL to be called
    expect(mockRevokeObjectURL).toHaveBeenCalledTimes(1);
  });

  it('revokes all object URLs on unmount', () => {
    const { unmount, container } = render(<NewDesapegaItemPage />);

    const file1 = new File(['(⌐□_□)'], 'chucknorris.png', { type: 'image/png' });
    const file2 = new File(['(o_o)'], 'bob.png', { type: 'image/png' });

    const input = container.querySelector('input[type="file"]');
    if (!input) throw new Error("File input not found");

    fireEvent.change(input, { target: { files: [file1, file2] } });

    expect(mockCreateObjectURL).toHaveBeenCalledTimes(2);

    // Unmount
    unmount();

    // Expect revokeObjectURL to be called for both
    expect(mockRevokeObjectURL).toHaveBeenCalledTimes(2);
  });
});
