import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { messages } from "@/lib/i18n/messages";
import RegisterPage from "./page";

vi.mock("@/lib/i18n/LanguageProvider", () => ({
    useLanguage: () => ({
        locale: "pt-BR" as const,
        t: (key: string, values?: Record<string, string | number>) => {
            let current: unknown = messages["pt-BR"];
            for (const part of key.split(".")) {
                if (!current || typeof current !== "object") return key;
                current = (current as Record<string, unknown>)[part];
            }
            if (typeof current !== "string") return key;
            let result = current;
            if (values) {
                Object.entries(values).forEach(([k, v]) => {
                    result = result.replace(`{${k}}`, String(v));
                });
            }
            return result;
        },
        setLocale: vi.fn(),
    }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/features/auth/store", () => ({
    useAuthStore: () => ({ signUp: vi.fn(), signInWithGoogle: vi.fn(), loading: false, user: null }),
}));
vi.mock("@/components/ui/toaster", () => ({ toaster: { error: vi.fn(), success: vi.fn() } }));
// The IBGE calls are network; the núcleo field does not depend on them.
vi.mock("@/lib/ibge", () => ({
    fetchStates: vi.fn(async () => []),
    fetchCitiesByState: vi.fn(async () => []),
}));
vi.mock("@/components/ui/color-mode", () => ({
    ColorModeButton: () => <button aria-label="tema" />,
    useColorMode: () => ({ colorMode: "light", toggleColorMode: vi.fn() }),
    useColorModeValue: (light: unknown) => light,
}));
vi.mock("@/components/ui/checkbox", () => ({
    Checkbox: ({ children }: { children?: React.ReactNode }) => <label>{children}</label>,
}));
vi.mock("@/components/ui/native-select", () => ({
    NativeSelectRoot: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    NativeSelectField: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} />,
}));
vi.mock("@chakra-ui/react", async () => {
    const actual = await vi.importActual("@chakra-ui/react");
    return {
        ...actual,
        Box: ({ children, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div {...p}>{children}</div>,
        Flex: ({ children, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div {...p}>{children}</div>,
        Text: ({ children, ...p }: React.HTMLAttributes<HTMLSpanElement>) => <span {...p}>{children}</span>,
        Button: ({ children, onClick, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
            <button onClick={onClick} {...p}>{children}</button>
        ),
        Input: (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} />,
        Icon: () => <span data-testid="icon" />,
    };
});

/** Fill step 1 and move to the step that holds região and núcleo. */
async function goToStep2() {
    render(<RegisterPage />);
    fireEvent.change(screen.getByPlaceholderText("Nome completo"), { target: { value: "Maria Silva" } });
    fireEvent.change(screen.getByPlaceholderText("Seu email"), { target: { value: "maria@exemplo.com" } });
    fireEvent.change(screen.getByPlaceholderText("Telefone (ex: 11999998888)"), { target: { value: "11999998888" } });
    fireEvent.change(screen.getByPlaceholderText("Criar senha"), { target: { value: "senha12345" } });
    fireEvent.change(screen.getByPlaceholderText("Confirmar senha"), { target: { value: "senha12345" } });
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    await screen.findAllByRole("combobox");
}

const regionSelect = () => screen.getAllByRole("combobox")[0];

describe("Cadastro — região sem núcleos", () => {
    beforeEach(() => vi.clearAllMocks());
    afterEach(cleanup);

    it("oferece Sede Geral como a primeira regi\u00e3o", async () => {
        await goToStep2();
        const labels = Array.from(regionSelect().querySelectorAll("option"))
            .map((o) => o.textContent?.trim())
            .filter((label) => label && label !== "Selecione sua regi\u00e3o");
        expect(labels[0]).toBe("Sede Geral");
    });

    it("remove o bloco inteiro de n\u00facleo ao escolher Sede Geral", async () => {
        await goToStep2();
        const before = screen.getAllByRole("combobox").length;
        expect(screen.getByText("N\u00facleo ou DAV")).toBeTruthy();

        fireEvent.change(regionSelect(), { target: { value: "Sede Geral" } });

        // Nem o campo nem o rotulo ficam para tras: um titulo sozinho sobre
        // nada e pior do que nao ter secao nenhuma.
        expect(screen.getAllByRole("combobox").length).toBeLessThan(before);
        expect(screen.queryByText("N\u00facleo ou DAV")).toBeNull();
    });

    it("mantém o seletor de núcleo para uma região numerada", async () => {
        await goToStep2();

        fireEvent.change(regionSelect(), { target: { value: "2\u00aa Regi\u00e3o" } });

        expect(screen.getByRole("option", { name: "N\u00facleo Tiuaco" })).toBeTruthy();
        expect(screen.getByText("N\u00facleo ou DAV")).toBeTruthy();
    });

    it("esquece o núcleo escolhido ao mudar de região", async () => {
        // Otherwise a hidden field would carry "Núcleo Tiuaco" into a Sede
        // Geral registration.
        await goToStep2();
        fireEvent.change(regionSelect(), { target: { value: "2\u00aa Regi\u00e3o" } });
        const nucleo = screen.getAllByRole("combobox")[1] as unknown as HTMLSelectElement;
        fireEvent.change(nucleo, { target: { value: "N\u00facleo Tiuaco" } });
        expect((screen.getAllByRole("combobox")[1] as unknown as HTMLSelectElement).value).toBe("N\u00facleo Tiuaco");

        fireEvent.change(regionSelect(), { target: { value: "3\u00aa Regi\u00e3o" } });

        expect((screen.getAllByRole("combobox")[1] as unknown as HTMLSelectElement).value).toBe("");
    });
});
