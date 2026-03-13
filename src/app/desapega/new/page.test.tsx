import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import NewDesapegaItemPage from './page';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { toaster } from '@/components/ui/toaster';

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

// Mock Chakra UI
vi.mock("@chakra-ui/react", async () => {
    return {
        Box: ({ children, onClick, ...props }: any) => <div onClick={onClick} {...props}>{children}</div>,
        Flex: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        Text: ({ children, ...props }: any) => <span {...props}>{children}</span>,
        Icon: () => <div data-testid="icon" />,
        Input: (props: any) => <input {...props} />,
        Button: ({ children, onClick, ...props }: any) => <button onClick={onClick} {...props}>{children}</button>,
        Textarea: (props: any) => <textarea {...props} />,
        Image: (props: any) => <img {...props} />,
        VStack: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        HStack: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        Container: ({ children, ...props }: any) => <div {...props}>{children}</div>,
        Heading: ({ children, ...props }: any) => <h2 {...props}>{children}</h2>,
    };
});

vi.mock("@/components/ui/native-select", () => ({
  NativeSelectRoot: ({ children, ...props }: any) => <div data-testid="select-root" {...props}>{children}</div>,
  NativeSelectField: ({ children, onChange, ...props }: any) => (
    <select onChange={onChange} {...props}>
      {children}
    </select>
  ),
}));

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

    const removeButtons = container.querySelectorAll('div > div > div > div > svg');
    // This is fragile selector.
    // The component renders `Icon as={LuX}`.
    // We mocked Icon as <div data-testid="icon" />.
    // So we can find the remove button by finding the icon.
    // But there are many icons.

    // Let's assume the remove button is the one associated with the image preview.
    // The image preview has alt={`Preview ${index + 1}`}
    const previewImg = screen.getByAltText('Preview 1');
    expect(previewImg).toBeDefined();

    // The remove button is a sibling or parent relative.
    // It is a sibling of the Image in the Box.
    // <Box position="absolute" ... onClick={() => removeImage(index)}> <Icon ... /> </Box>

    // Let's find the parent of the image, then find the remove button inside it.
    // The remove button has an onClick handler.
    const previewContainer = previewImg.parentElement;
    // The remove button is the second child (Image is first, Box is second).
    const removeButton = previewContainer?.children[1];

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
