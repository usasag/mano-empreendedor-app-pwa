import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Sidebar } from "./Sidebar";

vi.mock("@chakra-ui/react", async () => {
    const actual = await vi.importActual("@chakra-ui/react");
    return {
        ...actual,
        Box: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <div {...props}>{children}</div>,
        Flex: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <div {...props}>{children}</div>,
        Text: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <span {...props}>{children}</span>,
        Icon: () => <span data-testid="icon" />,
        Image: (props: Record<string, unknown>) => <img {...props} alt="" />,
    };
});

vi.mock("next/navigation", () => ({
    usePathname: () => "/my-courses",
}));

vi.mock("@/features/auth/store", () => ({
    useAuthStore: () => ({
        profile: {
            role: "instrutor",
            interests: ["instrutor"],
        },
    }),
}));

vi.mock("@/features/cart/store", () => ({
    useCartCount: () => 0,
}));

vi.mock("@/components/ui/color-mode", () => ({
    ColorModeButton: () => <button type="button">toggle</button>,
}));

describe("Sidebar instructor tour target", () => {
    it("renders Meus Cursos link with instructor tour selector", () => {
        const { container } = render(<Sidebar />);
        expect(screen.getByText("Meus Cursos")).toBeDefined();

        const target = container.querySelector('[data-tour="sidebar-my-courses"]');
        expect(target).toBeTruthy();
    });
});
