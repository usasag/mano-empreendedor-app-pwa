"use client";

import { useState } from "react";
import { Box, Flex, Text, Button, Icon, Textarea } from "@chakra-ui/react";
import { LuTriangleAlert, LuFileText, LuShield, LuChevronDown, LuChevronUp } from "react-icons/lu";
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

const itemTypeLabels: Record<AdminRejectionModalProps["itemType"], string> = {
    loja: "Loja",
    curso: "Curso",
    produto: "Produto",
};

export function AdminRejectionModal({ open, onClose, onConfirm, itemName, itemType }: AdminRejectionModalProps) {
    const [reason, setReason] = useState("");
    const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);
    const { locale } = useLanguage();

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

    const isReasonValid = reason.trim().length >= 20;

    return (
        <DialogRoot open={open} onOpenChange={(e) => { if (!e.open) handleClose(); }}>
            <DialogContent maxW="lg">
                <DialogHeader>
                    <DialogTitle>
                        Rejeitar {itemTypeLabels[itemType]}: {itemName}
                    </DialogTitle>
                </DialogHeader>
                <DialogCloseTrigger />

                <DialogBody>
                    {/* Warning banner */}
                    <Box
                        bg="orange.50"
                        border="1px solid"
                        borderColor="orange.200"
                        borderRadius="lg"
                        p={4}
                        mb={4}
                    >
                        <Flex align="flex-start" gap={3}>
                            <Icon as={LuTriangleAlert} color="orange.500" boxSize="20px" mt="2px" />
                            <Text fontSize="sm" color="orange.800">
                                A rejeição é uma decisão da administração. Certifique-se de que esta decisão foi
                                discutida internamente antes de prosseguir, a menos que o item viole
                                claramente os Termos de Uso.
                            </Text>
                        </Flex>
                    </Box>

                    {/* Reason textarea */}
                    <Box mb={4}>
                        <Text fontSize="sm" fontWeight="600" mb={2}>
                            Motivo da rejeição (será enviado ao usuário)
                        </Text>
                        <Textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Descreva o motivo da rejeição, citando os termos ou políticas violados quando aplicável..."
                            minH="120px"
                            resize="vertical"
                        />
                        {reason.length > 0 && reason.trim().length < 20 && (
                            <Text fontSize="xs" color="red.500" mt={1}>
                                Mínimo de 20 caracteres ({reason.trim().length}/20)
                            </Text>
                        )}
                    </Box>

                    {/* Expandable legal sections */}
                    <Box>
                        {/* Terms of Service */}
                        <Button
                            variant="ghost"
                            w="100%"
                            justifyContent="space-between"
                            onClick={() => toggleSection("terms")}
                            mb={expandedSection === "terms" ? 2 : 0}
                            size="sm"
                        >
                            <Flex align="center" gap={2}>
                                <Icon as={LuFileText} />
                                <Text>📄 Termos de Uso</Text>
                            </Flex>
                            <Icon as={expandedSection === "terms" ? LuChevronUp : LuChevronDown} />
                        </Button>
                        {expandedSection === "terms" && (
                            <Box
                                maxH="300px"
                                overflowY="auto"
                                border="1px solid"
                                borderColor="border.default"
                                borderRadius="md"
                                p={4}
                                mb={3}
                                bg="bg.subtle"
                            >
                                {termsSections.map((section) => (
                                    <Box key={section.title} mb={4}>
                                        <Text fontWeight="700" fontSize="sm" mb={1}>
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

                        {/* Privacy Policy */}
                        <Button
                            variant="ghost"
                            w="100%"
                            justifyContent="space-between"
                            onClick={() => toggleSection("privacy")}
                            mb={expandedSection === "privacy" ? 2 : 0}
                            size="sm"
                        >
                            <Flex align="center" gap={2}>
                                <Icon as={LuShield} />
                                <Text>🔒 Política de Privacidade</Text>
                            </Flex>
                            <Icon as={expandedSection === "privacy" ? LuChevronUp : LuChevronDown} />
                        </Button>
                        {expandedSection === "privacy" && (
                            <Box
                                maxH="300px"
                                overflowY="auto"
                                border="1px solid"
                                borderColor="border.default"
                                borderRadius="md"
                                p={4}
                                bg="bg.subtle"
                            >
                                {privacySections.map((section) => (
                                    <Box key={section.title} mb={4}>
                                        <Text fontWeight="700" fontSize="sm" mb={1}>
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

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose}>
                        Cancelar
                    </Button>
                    <Button
                        bg="red.500"
                        color="white"
                        _hover={{ bg: "red.600" }}
                        disabled={!isReasonValid}
                        onClick={handleConfirm}
                    >
                        Confirmar Rejeição
                    </Button>
                </DialogFooter>
            </DialogContent>
        </DialogRoot>
    );
}
