"use client";

import { ChakraProvider } from "@chakra-ui/react";
import {
    ColorModeProvider,
    type ColorModeProviderProps,
} from "../ui/color-mode";
import { system } from "@/theme";

export function Provider(props: ColorModeProviderProps & { children: React.ReactNode }) {
    return (
        <ChakraProvider value={system}>
            <ColorModeProvider {...props} />
        </ChakraProvider>
    );
}
