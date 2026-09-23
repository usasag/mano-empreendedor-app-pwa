"use client";

import { Button, Icon, Text } from "@chakra-ui/react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LuLanguages } from "react-icons/lu";
import { useSyncExternalStore } from "react";

/** Returns true only on the client after hydration. */
function useIsHydrated() {
    return useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );
}

export function LanguageToggle() {
    const { locale, setLocale } = useLanguage();
    const isHydrated = useIsHydrated();

    const toggleLanguage = () => {
        const nextLocale = locale === "pt-BR" ? "en-US" : "pt-BR";
        void setLocale(nextLocale);
    };

    // Render a stable placeholder until hydration is complete so the
    // server-rendered HTML always matches the first client paint.
    const label = isHydrated ? (locale === "pt-BR" ? "EN" : "PT") : "PT";

    return (
        <Button
            variant="ghost"
            size="md"
            onClick={toggleLanguage}
            display="flex"
            alignItems="center"
            gap="8px"
            px="12px"
            minH="44px"
            borderRadius="lg"
            _hover={{ bg: "whiteAlpha.200" }}
            color="inherit"
        >
            <Icon as={LuLanguages} boxSize="20px" />
            <Text fontSize="sm" fontWeight="600" textTransform="uppercase">
                {label}
            </Text>
        </Button>
    );
}
