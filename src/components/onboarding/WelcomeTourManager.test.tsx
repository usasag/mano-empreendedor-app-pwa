import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { WelcomeTourManager } from "./WelcomeTourManager";

const mockGetTourState = vi.fn();
const mockSetTourCompleted = vi.fn();

vi.mock("./OnboardingTour", () => ({
    getTourState: (...args: unknown[]) => mockGetTourState(...args),
    setTourCompleted: (...args: unknown[]) => mockSetTourCompleted(...args),
    OnboardingTour: ({ steps, tourId }: { steps: Array<{ target: string }>; tourId: string }) => (
        <div data-testid="onboarding-tour">
            <span>{tourId}</span>
            {steps.map((step) => (
                <span key={step.target}>{step.target}</span>
            ))}
        </div>
    ),
}));

vi.mock("framer-motion", () => ({
    motion: {
        create: (Component: React.ElementType) => (props: Record<string, unknown>) => <Component {...props} />,
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@chakra-ui/react", async () => {
    const actual = await vi.importActual("@chakra-ui/react");
    return {
        ...actual,
        Box: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <div {...props}>{children}</div>,
        Flex: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <div {...props}>{children}</div>,
        Text: ({ children, ...props }: { children?: React.ReactNode } & Record<string, unknown>) => <span {...props}>{children}</span>,
        Button: ({ children, onClick, ...props }: { children?: React.ReactNode; onClick?: () => void } & Record<string, unknown>) => <button onClick={onClick} {...props}>{children}</button>,
        Icon: () => <span data-testid="icon" />,
    };
});

describe("WelcomeTourManager instructor flow", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGetTourState.mockReturnValue(null);
    });

    it("starts instructor tour and includes all expected targets", async () => {
        render(<WelcomeTourManager interests={["instrutor"]} onComplete={vi.fn()} />);

        const startBtn = await screen.findByRole("button", { name: /Vamos lá!/i });
        fireEvent.click(startBtn);

        expect(await screen.findByTestId("onboarding-tour")).toBeDefined();
        expect(screen.getByText("instructor-welcome")).toBeDefined();
        expect(screen.getByText('[data-tour="sidebar-my-courses"]')).toBeDefined();
        expect(screen.getByText('[data-tour="course-title"]')).toBeDefined();
        expect(screen.getByText('[data-tour="course-description"]')).toBeDefined();
        expect(screen.getByText('[data-tour="course-submit"]')).toBeDefined();
    });
});
