import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
    globalCss: {
        "html, body": {
            bg: "bg.canvas",
            color: "fg.default",
            fontFamily: "var(--font-inter), system-ui, sans-serif",
            minHeight: "100dvh",
        },
        "*": {
            borderColor: "border.default",
        },
        ".chakra-button": {
            paddingInline: "16px",
        },
        ".chakra-input, .chakra-textarea, .chakra-native-select__field": {
            paddingInline: "12px",
        },
    },
    theme: {
        tokens: {
            colors: {
                brand: {
                    primary: { value: "#3B82F6" }, // Soft Blue
                    "primary.light": { value: "#60A5FA" },
                    "primary.dark": { value: "#2563EB" },
                    secondary: { value: "#14B8A6" }, // Teal
                    "secondary.light": { value: "#2DD4BF" },
                    "secondary.dark": { value: "#0D9488" },
                    accent: { value: "#F59E0B" }, // Amber
                    warning: { value: "#FBBF24" },
                    success: { value: "#10B981" },
                    error: { value: "#EF4444" },
                },
            },
            fonts: {
                heading: { value: "var(--font-inter), system-ui, sans-serif" },
                body: { value: "var(--font-inter), system-ui, sans-serif" },
            },
            radii: {
                card: { value: "20px" },
                button: { value: "14px" },
                input: { value: "14px" },
                full: { value: "9999px" },
            },
        },
        semanticTokens: {
            colors: {
                "bg.canvas": {
                    value: { _light: "#F8F9FA", _dark: "#121212" },
                },
                "bg.surface": {
                    value: { _light: "#FFFFFF", _dark: "#1E1E1E" },
                },
                "bg.panel": {
                    value: { _light: "#F1F3F5", _dark: "#2A2A2A" },
                },
                "bg.muted": {
                    value: { _light: "#E8EAED", _dark: "#333333" },
                },
                "bg.subtle": {
                    value: { _light: "#F5F6F7", _dark: "#252525" },
                },
                "fg.default": {
                    value: { _light: "#1F2937", _dark: "#F3F4F6" },
                },
                "fg.muted": {
                    value: { _light: "#4B5563", _dark: "#B0B8C4" },
                },
                "border.default": {
                    value: { _light: "#E5E7EB", _dark: "#3D4654" },
                },
                "brand.primary.fg": {
                    value: { _light: "#3B82F6", _dark: "#60A5FA" },
                },
            },
        },
    },
});

export const system = createSystem(defaultConfig, config);
