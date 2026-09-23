"use client";

import { useState } from "react";
import { Box, Flex, Text, Button, Icon, Textarea } from "@chakra-ui/react";
import { LuTriangleAlert, LuFileText, LuShield, LuChevronDown, LuChevronUp, LuBan } from "react-icons/lu";
import {
    DialogRoot,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogBody,
    DialogFooter,
    DialogCloseTrigger,
} from "@/components/ui/dialog";
import { termsFullContent } from "@/content/legal/terms-full";
import { privacyFullContent } from "@/content/legal/privacy-full";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface AdminRejectionModalProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => void;
    itemName: string;
    itemType: "loja" | "curso" | "produto";
}

type ExpandedSection = null | "terms" | "privacy";

const MIN_REASON = 20;

export function AdminRejectionModal({ open, onClose, onConfirm, itemName, itemType }: AdminRejectionModalProps) {
    const [reason, setReason] = useState("");
    const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);
    const { locale, t } = useLanguage();

    const resetState = () => {
        setReason("");
        setExpandedSection(null);
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const handleConfirm = () => {
        onConfirm(reason);
        resetState();
    };

    const toggleSection = (section: ExpandedSection) => {
        setExpandedSection((prev) => (prev === section ? null : section));
    };

    const termsSections = termsFullContent[locale] ?? termsFullContent["pt-BR"];
    const privacySections = privacyFullContent[locale] ?? privacyFullContent["pt-BR"];

    const trimmedLength = reason.trim().length;
    const isReasonValid = trimmedLength >= MIN_REASON;

    const legalPanelStyles = {
        maxH: "200px",
        overflowY: "auto" as const,
        borderWidth: "1px",
        borderColor: "border.default",
        borderTopWidth: "0",
        borderBottomRadius: "lg",
        px: 4,
        py: 3,
        mb: 2,
        bg: "bg.subtle",
    };

    /**
     * A ghost button on the modal's own colour looked like a line of text.
     * These read as controls: their own surface, a border, and a hover state.
     */
    const legalTriggerStyles = (expanded: boolean) => ({
        variant: "plain" as const,
        w: "100%",
        justifyContent: "space-between" as const,
        h: "auto",
        px: 4,
        py: 3,
        bg: "bg.muted",
        color: "fg.default",
        borderWidth: "1px",
        borderColor: "border.default",
        borderRadius: "lg",
        borderBottomRadius: expanded ? "0" : "lg",
        _hover: { bg: "bg.panel", borderColor: "brand.primary" },
        mb: expanded ? 0 : 2,
    });

    return (
        <DialogRoot open={open} onOpenChange={(e) => { if (!e.open) handleClose(); }} placement="center" scrollBehavior="inside">
            {/* The dialog used to grow past the viewport once a legal section was
                expanded, pushing its own title off the top of the screen. Capping
                the height and scrolling the body keeps header and footer reachable.
                The background is pinned so the accordion surfaces inside have a
                known colour to contrast against. */}
            <DialogContent
                maxW="lg"
                maxH="90dvh"
                display="flex"
                flexDirection="column"
                bg="bg.panel"
            >
                <DialogHeader px={6} pt={5} pb={4} borderBottomWidth="1px" borderColor="border.default">
                    <Flex align="center" gap={3}>
                        <Flex
                            align="center"
                            justify="center"
                            w="36px"
                            h="36px"
                            flexShrink={0}
                            borderRadius="full"
                            bg="red.subtle"
                            color="red.fg"
                        >
                            <Icon as={LuBan} boxSize="18px" />
                        </Flex>
                        <Box minW={0}>
                            <DialogTitle fontSize="md" lineHeight="1.3">
                                {t(`admin.rejection.itemTypes.${itemType}`)}
                            </DialogTitle>
                            <Text fontSize="sm" color="fg.muted" lineClamp={1}>
                                {itemName}
                            </Text>
                        </Box>
                    </Flex>
                </DialogHeader>
                <DialogCloseTrigger />

                <DialogBody flex="1" overflowY="auto" px={6} py={5}>
                    {/* Warning — semantic tokens so it is readable in dark mode too. */}
                    <Box
                        colorPalette="orange"
                        bg="colorPalette.subtle"
                        borderWidth="1px"
                        borderColor="colorPalette.muted"
                        borderRadius="lg"
                        p={3}
                        mb={4}
                    >
                        <Flex align="flex-start" gap={3}>
                            <Icon as={LuTriangleAlert} color="colorPalette.fg" boxSize="18px" mt="2px" flexShrink={0} />
                            <Text fontSize="xs" color="fg.default" lineHeight="1.5">
                                {t("admin.rejection.warning")}
                            </Text>
                        </Flex>
                    </Box>

                    {/* Reason */}
                    <Box mb={5}>
                        <Text fontSize="sm" fontWeight="600" mb={1}>
                            {t("admin.rejection.reasonLabel")}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" mb={2}>
                            {t("admin.rejection.reasonHelp")}
                        </Text>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder={t("admin.rejection.reasonPlaceholder")}
                            minH="130px"
                            resize="vertical"
                            bg="transparent"
                            color="fg.default"
                            borderWidth="1px"
                            borderColor={trimmedLength > 0 && !isReasonValid ? "red.500" : "border.emphasized"}
                            borderRadius="lg"
                            px={3}
                            py={2}
                            _placeholder={{ color: "fg.muted" }}
                            _focus={{
                                borderColor: "red.500",
                                boxShadow: "0 0 0 1px var(--chakra-colors-red-500)",
                                outline: "none",
                            }}
                        />
                        <Flex justify="flex-end" mt={1.5}>
                            <Text
                                fontSize="xs"
                                // Neutral until they actually start typing: scolding
                                // an empty field before any input is just noise.
                                color={trimmedLength > 0 && !isReasonValid ? "red.500" : "fg.muted"}
                                fontVariantNumeric="tabular-nums"
                            >
                                {trimmedLength}/{MIN_REASON} caracteres
                            </Text>
                        </Flex>
                    </Box>

                    {/* Legal references — clearly secondary, not competing with the form. */}
                    <Box borderTopWidth="1px" borderColor="border.default" pt={3}>
                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>
                            {t("admin.rejection.legalTitle")}
                        </Text>

                        <Button
                            {...legalTriggerStyles(expandedSection === "terms")}
                            onClick={() => toggleSection("terms")}
                        >
                            <Flex align="center" gap={2}>
                                <Icon as={LuFileText} boxSize="14px" />
                                <Text fontSize="sm">{t("admin.rejection.termsToggle")}</Text>
                            </Flex>
                            <Icon as={expandedSection === "terms" ? LuChevronUp : LuChevronDown} boxSize="14px" />
                        </Button>
                        {expandedSection === "terms" && (
                            <Box {...legalPanelStyles}>
                                {termsSections.map((section) => (
                                    <Box key={section.title} mb={3}>
                                        <Text fontWeight="700" fontSize="xs" mb={1}>
                                            {section.title}
                                        </Text>
                                        {section.intro && (
                                            <Text fontSize="xs" color="fg.muted" mb={1}>
                                                {section.intro}
                                            </Text>
                                        )}
                                        {section.bullets && (
                                            <Box as="ul" pl={4} fontSize="xs" color="fg.muted">
                                                {section.bullets.map((bullet, i) => (
                                                    <Box as="li" key={i}>{bullet}</Box>
                                                ))}
                                            </Box>
                                        )}
                                    </Box>
                                ))}
                            </Box>
                        )}

                        <Button
                            {...legalTriggerStyles(expandedSection === "privacy")}
                            onClick={() => toggleSection("privacy")}
                        >
                            <Flex align="center" gap={2}>
                                <Icon as={LuShield} boxSize="14px" />
                                <Text fontSize="sm">{t("admin.rejection.privacyToggle")}</Text>
                            </Flex>
                            <Icon as={expandedSection === "privacy" ? LuChevronUp : LuChevronDown} boxSize="14px" />
                        </Button>
                        {expandedSection === "privacy" && (
                            <Box {...legalPanelStyles} mb={0}>
                                {privacySections.map((section) => (
                                    <Box key={section.title} mb={3}>
                                        <Text fontWeight="700" fontSize="xs" mb={1}>
                                            {section.title}
                                        </Text>
                                        {section.intro && (
                                            <Text fontSize="xs" color="fg.muted" mb={1}>
                                                {section.intro}
                                            </Text>
                                        )}
                                        {section.subTitles && section.subTitles.map((sub) => (
                                            <Box key={sub.title} mb={2} pl={2}>
                                                <Text fontSize="xs" fontWeight="600" color="fg.muted">
                                                    {sub.title}
                                                </Text>
                                                <Box as="ul" pl={4} fontSize="xs" color="fg.muted">
                                                    {sub.bullets.map((bullet, i) => (
                                                        <Box as="li" key={i}>{bullet}</Box>
                                                    ))}
                                                </Box>
                                            </Box>
                                        ))}
                                        {section.bullets && (
                                            <Box as="ul" pl={4} fontSize="xs" color="fg.muted">
                                                {section.bullets.map((bullet, i) => (
                                                    <Box as="li" key={i}>{bullet}</Box>
                                                ))}
                                            </Box>
                                        )}
                                    </Box>
                                ))}
                            </Box>
                        )}
                    </Box>
                </DialogBody>

                <DialogFooter
                    borderTopWidth="1px"
                    borderColor="border.default"
                    px={6}
                    pt={4}
                    pb={5}
                    gap={2}
                    flexDirection="column"
                    alignItems="stretch"
                >
                    {/* Saying why the button is dead beats leaving it greyed out. */}
                    {!isReasonValid && (
                        <Text fontSize="xs" color="fg.muted">
                            {t("admin.rejection.disabledHint")}
                        </Text>
                    )}
                    <Flex gap={3} justify="flex-end">
                        <Button variant="outline" px={4} onClick={handleClose}>
                            {t("admin.rejection.cancelBtn")}
                        </Button>
                        <Button
                            colorPalette="red"
                            px={5}
                            gap="8px"
                            disabled={!isReasonValid}
                            onClick={handleConfirm}
                        >
                            <Icon as={LuBan} boxSize="16px" />
                            {t("admin.rejection.confirmBtn")}
                        </Button>
                    </Flex>
                </DialogFooter>
            </DialogContent>
        </DialogRoot>
    );
}
