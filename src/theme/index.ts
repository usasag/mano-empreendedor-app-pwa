import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
    globalCss: {
        "html, body": {
            backgroundColor: "brand.bg",
            color: "gray.900",
            fontFamily: "var(--font-inter), system-ui, sans-serif",
            minHeight: "100dvh",
        },
        "*": {},
    },
    theme: {
        tokens: {
            colors: {
                brand: {
                    primary: { value: "#1976D2" },
                    "primary.light": { value: "#2196F3" },
                    "primary.dark": { value: "#1565C0" },
                    secondary: { value: "#00ACC1" },
                    "secondary.light": { value: "#26C6DA" },
                    "secondary.dark": { value: "#00838F" },
                    accent: { value: "#FF9800" },
                    "accent.light": { value: "#FFB74D" },
                    warning: { value: "#FFC107" },
                    bg: { value: "#F8F9FA" },
                    "bg.card": { value: "#FFFFFF" },
                    "bg.elevated": { value: "#FFFFFF" },
                    success: { value: "#4CAF50" },
                    error: { value: "#F44336" },
                },
            },
            fonts: {
                heading: { value: "var(--font-inter), system-ui, sans-serif" },
                body: { value: "var(--font-inter), system-ui, sans-serif" },
            },
            fontSizes: {
                xs: { value: "0.75rem" },
                sm: { value: "0.875rem" },
                md: { value: "1rem" },
                lg: { value: "1.125rem" },
                xl: { value: "1.25rem" },
                "2xl": { value: "1.5rem" },
                "3xl": { value: "1.875rem" },
                "4xl": { value: "2.25rem" },
            },
            radii: {
                card: { value: "16px" },
                button: { value: "12px" },
                input: { value: "12px" },
                full: { value: "9999px" },
            },
            shadows: {
                card: { value: "0 2px 12px 0 rgba(0,0,0,0.06)" },
                elevated: { value: "0 8px 24px 0 rgba(0,0,0,0.10)" },
                nav: { value: "0 -2px 12px 0 rgba(0,0,0,0.06)" },
            },
        },
        semanticTokens: {
            colors: {
                "bg.canvas": { value: "{colors.brand.bg}" },
                "bg.surface": { value: "{colors.brand.bg.card}" },
            },
        },
    },
});

export const system = createSystem(defaultConfig, config);
