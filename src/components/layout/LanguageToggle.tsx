"use client";

import { Button, Icon, Text } from "@chakra-ui/react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LuLanguages } from "react-icons/lu";

export function LanguageToggle() {
    const { locale, setLocale } = useLanguage();

    const toggleLanguage = () => {
        const nextLocale = locale === "pt-BR" ? "en-US" : "pt-BR";
        setLocale(nextLocale);
    };

    return (
        <Button
            variant="ghost"
            size="md"
            onClick={toggleLanguage}
            display="flex"
            alignItems="center"
            gap="8px"
            px="12px"
            borderRadius="lg"
            _hover={{ bg: "whiteAlpha.200" }}
            color="inherit"
        >
            <Icon as={LuLanguages} boxSize="20px" />
            <Text fontSize="sm" fontWeight="600" textTransform="uppercase">
                {locale === "pt-BR" ? "EN" : "PT"}
            </Text>
        </Button>
    );
}
