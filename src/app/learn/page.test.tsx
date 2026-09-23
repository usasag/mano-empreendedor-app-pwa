import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { messages } from "@/lib/i18n/messages";
import { CDU_ADMIN_UID } from "@/lib/constants";
import LearnPage from "./page";

vi.mock("@/lib/i18n/LanguageProvider", () => ({
    useLanguage: () => ({
        locale: "pt-BR" as const,
        t: (key: string, variables?: Record<string, string | number>) => {
            let current: unknown = messages["pt-BR"];
            for (const part of key.split(".")) {
                if (!current || typeof current !== "object") return key;
                current = (current as Record<string, unknown>)[part];
            }
            if (typeof current !== "string") return key;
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

const course = (over: Record<string, unknown>) => ({
    id: "c",
    instructorId: "member-1",
    owner: { uid: "member-1", displayName: "Maria", email: "maria@exemplo.com" },
    description: "",
    modules: [{ id: "m", title: "M", order: 0, lessons: [] }],
    level: "Iniciante",
    tags: [],
    categories: [],
    enrollmentCount: 0,
    rating_avg: 0,
    rating_count: 0,
    status: "approved",
    ...over,
});

// The course at the heart of the report: published by a member, in a category
// that matches neither track's keywords, so it appeared on no screen at all.
const CROCHET = course({ id: "crochet", title: "Crochê para iniciantes", categories: ["Artesanato"] });
const CDU_COURSE = course({
    id: "cdu",
    title: "Como abrir seu negócio",
    owner: { uid: CDU_ADMIN_UID, displayName: "Casa da União", email: "ti.profamilia@casadauniao.org.br" },
    categories: ["Empreendedorismo e Inovação"],
});
const MEMBER_MARKETING = course({
    id: "mkt",
    title: "Marketing para artesãos",
    categories: ["Marketing"],
});

// The subject here is which courses survive the tab filter, not how a card
// paints, so the card is reduced to its title.
vi.mock("@/features/learn/components/CourseCard", () => ({
    CourseCard: ({ course }: { course: { title: string } }) => <div>{course.title}</div>,
}));

vi.mock("@/components/ui/native-select", () => ({
    NativeSelectRoot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    NativeSelectField: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} />,
}));

// The real Chakra primitives read recipe context and throw without a
// <ChakraProvider>; the same shim the other page tests use.
vi.mock("@chakra-ui/react", async () => {
    const actual = await vi.importActual("@chakra-ui/react");
    return {
        ...actual,
        Box: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
        Flex: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
        Text: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span {...props}>{children}</span>,
        SimpleGrid: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
        Button: ({ children, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
            <button onClick={onClick} {...props}>{children}</button>
        ),
        Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
        Icon: () => <span data-testid="icon" />,
        Spinner: () => <span data-testid="spinner" />,
    };
});

const mockFetchCourses = vi.fn();

// Mutable so a test can sign someone in or enrol them.
let mockEnrollments: Array<{ courseId: string; progress: number }> = [];
let mockUser: { uid: string } | null = null;

vi.mock("@/features/learn/store", () => ({
    useLearnStore: () => ({
        courses: [CROCHET, CDU_COURSE, MEMBER_MARKETING],
        userEnrollments: mockEnrollments,
        loadingCourses: false,
        fetchCourses: mockFetchCourses,
        fetchUserEnrollments: vi.fn(),
    }),
}));

vi.mock("@/features/auth/store", () => ({
    useAuthStore: () => ({ user: mockUser }),
}));

const openCommunityTab = () =>
    fireEvent.click(screen.getByRole("button", { name: "Comunidade" }));

describe("LearnPage — Comunidade tab", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockEnrollments = [];
        mockUser = null;
    });
    // This project does not register RTL’s global cleanup, so without this the
    // previous test’s page stays mounted and every query matches twice.
    afterEach(cleanup);

    it("hides a member's craft course from both institutional tracks", () => {
        render(<LearnPage />);
        // Default tab is Empreendedorismo…
        expect(screen.queryByText("Crochê para iniciantes")).toBeNull();
        // …and the other track is no better.
        fireEvent.click(screen.getByRole("button", { name: /Empregabilidade/ }));
        expect(screen.queryByText("Crochê para iniciantes")).toBeNull();
    });

    it("shows that same course under Comunidade", () => {
        render(<LearnPage />);
        openCommunityTab();
        expect(screen.getByText("Crochê para iniciantes")).toBeTruthy();
    });

    it("keeps the Casa da União's own courses out of Comunidade", () => {
        render(<LearnPage />);
        openCommunityTab();
        expect(screen.queryByText("Como abrir seu negócio")).toBeNull();
    });

    it("finds a course by name from any tab, because search is not scoped to one", () => {
        render(<LearnPage />);
        // The reported complaint, in miniature: the author types the name of
        // the course they just published while sitting on the default tab.
        fireEvent.change(screen.getByPlaceholderText(/Buscar cursos/), {
            target: { value: "crochê" },
        });
        expect(screen.getByText("Crochê para iniciantes")).toBeTruthy();
        expect(screen.getByText("Buscando em todos os cursos")).toBeTruthy();
    });

    it("lists an enrolled craft course under Matriculados", () => {
        // Scoping this list by track told a member enrolled in a crafts course
        // that they had not enrolled in anything.
        mockUser = { uid: "member-9" };
        mockEnrollments = [{ courseId: "crochet", progress: 10 }];
        render(<LearnPage />);

        fireEvent.click(screen.getByRole("button", { name: "Matriculados" }));
        expect(screen.getByText("Crochê para iniciantes")).toBeTruthy();
        expect(screen.queryByText("Você ainda não se matriculou em nenhum curso.")).toBeNull();
    });

    it("still lists a member's course in the track it matches, as well as in Comunidade", () => {
        render(<LearnPage />);
        // "Marketing" is an empreendedorismo keyword, so it belongs to both.
        expect(screen.getByText("Marketing para artesãos")).toBeTruthy();
        openCommunityTab();
        expect(screen.getByText("Marketing para artesãos")).toBeTruthy();
    });
});
