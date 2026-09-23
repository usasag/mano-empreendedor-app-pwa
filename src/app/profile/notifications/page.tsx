"use client";

import { useState, useEffect } from "react";
import { Box, Flex, Text, Icon, Button, Spinner, Container } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuBell,
    LuMail,
    LuSmartphone,
} from "react-icons/lu";
import Link from "next/link";
import { useAuthStore } from "@/features/auth/store";
import { useNotificationStore } from "@/features/notifications/store";
import { Switch } from "@/components/ui/switch";
import { toaster } from "@/components/ui/toaster";
import {
    NOTIFICATION_TYPE_GROUPS,
    NOTIFICATION_TYPE_LABELS,
    createDefaultPreferences,
} from "@/types/notification";
import type { NotificationPreferences, NotificationType } from "@/types/notification";

const MotionBox = motion.create(Box);

export default function NotificationPreferencesPage() {
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const updatePreferences = useNotificationStore((s) => s.updatePreferences);

    const [preferences, setPreferences] = useState<NotificationPreferences>(() =>
        profile?.notificationPreferences || createDefaultPreferences()
    );
    const [saving, setSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        if (profile?.notificationPreferences) {
            setPreferences(profile.notificationPreferences);
        }
    }, [profile?.notificationPreferences]);

    const togglePush = (type: NotificationType) => {
        setPreferences((prev) => ({
            ...prev,
            push: { ...prev.push, [type]: !prev.push[type] },
        }));
        setHasChanges(true);
    };

    const toggleEmail = (type: NotificationType) => {
        setPreferences((prev) => ({
            ...prev,
            email: { ...prev.email, [type]: !prev.email[type] },
        }));
        setHasChanges(true);
    };

    const handleSave = async () => {
        if (!user) return;
        setSaving(true);
        try {
            await updatePreferences(user.uid, preferences);
            setHasChanges(false);
            toaster.success({ title: "Preferências salvas!" });
        } catch {
            toaster.error({ title: "Erro ao salvar preferências" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="80px">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "32px" }}
                pt={{ base: "48px", md: "32px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" gap={3} mb={2}>
                    <Link href="/profile">
                        <Button
                            variant="ghost"
                            size="sm"
                            color="whiteAlpha.800"
                            _hover={{ bg: "whiteAlpha.200" }}
                            p={2}
                            minW="44px"
                            minH="44px"
                            aria-label="Voltar"
                        >
                            <Icon as={LuArrowLeft} boxSize="20px" />
                        </Button>
                    </Link>
                    <Text fontSize="2xl" fontWeight="800">
                        Preferências de Notificação
                    </Text>
                </Flex>
                <Text fontSize="sm" opacity={0.85}>
                    Escolha como deseja ser notificado
                </Text>
            </MotionBox>

            <Container px={4} maxW="container.md" mt="-30px" position="relative" zIndex={1}>
                {/* Enable Push Button */}
                {user && !profile?.fcmTokens?.length && (
                    <Box bg="bg.surface" borderRadius="16px" p="4" mb="4" boxShadow="card">
                        <Flex align="center" gap="3">
                            <Icon as={LuSmartphone} boxSize="20px" color="brand.primary" />
                            <Box flex="1">
                                <Text fontWeight="600" fontSize="sm">Ativar notificações push</Text>
                                <Text fontSize="xs" color="fg.muted">Receba alertas mesmo com o app fechado</Text>
                            </Box>
                            <Button
                                size="sm"
                                bg="brand.primary"
                                color="white"
                                borderRadius="10px"
                                onClick={() => useNotificationStore.getState().enablePush(user.uid)}
                            >
                                Ativar
                            </Button>
                        </Flex>
                    </Box>
                )}

                {/* Column Headers */}
                <Flex bg="bg.surface" borderRadius="16px 16px 0 0" px="4" py="3" boxShadow="card" mb="1px">
                    <Text flex="1" fontSize="sm" fontWeight="700" color="fg.default">
                        Tipo de notificação
                    </Text>
                    <Flex gap="6" align="center">
                        <Flex gap="1" align="center" w="70px" justify="center">
                            <Icon as={LuSmartphone} boxSize="14px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted" fontWeight="600">Push</Text>
                        </Flex>
                        <Flex gap="1" align="center" w="70px" justify="center">
                            <Icon as={LuMail} boxSize="14px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted" fontWeight="600">E-mail</Text>
                        </Flex>
                    </Flex>
                </Flex>

                {/* Groups */}
                {Object.entries(NOTIFICATION_TYPE_GROUPS).map(([groupName, types]) => (
                    <Box key={groupName} bg="bg.surface" mb="3" boxShadow="card" borderRadius="16px" overflow="hidden">
                        <Text
                            px="4"
                            py="2.5"
                            fontSize="xs"
                            fontWeight="700"
                            color="brand.primary"
                            bg="brand.primary/5"
                            textTransform="uppercase"
                            letterSpacing="0.05em"
                        >
                            {groupName}
                        </Text>
                        {types.map((type) => (
                            <Flex
                                key={type}
                                align="center"
                                px="4"
                                py="2.5"
                                borderBottom="1px solid"
                                borderColor="border.default"
                                _last={{ borderBottom: "none" }}
                            >
                                <Text flex="1" fontSize="sm" color="fg.default">
                                    {NOTIFICATION_TYPE_LABELS[type]}
                                </Text>
                                <Flex gap="6" align="center">
                                    <Box w="70px" display="flex" justifyContent="center">
                                        <Switch
                                            size="sm"
                                            checked={preferences.push[type] !== false}
                                            onCheckedChange={() => togglePush(type)}
                                        />
                                    </Box>
                                    <Box w="70px" display="flex" justifyContent="center">
                                        <Switch
                                            size="sm"
                                            checked={preferences.email[type] !== false}
                                            onCheckedChange={() => toggleEmail(type)}
                                        />
                                    </Box>
                                </Flex>
                            </Flex>
                        ))}
                    </Box>
                ))}

                {/* Save Button */}
                {hasChanges && (
                    <MotionBox
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        position="sticky"
                        bottom="80px"
                    >
                        <Button
                            w="100%"
                            bg="brand.primary"
                            color="white"
                            size="lg"
                            borderRadius="16px"
                            loading={saving}
                            onClick={handleSave}
                            boxShadow="lg"
                        >
                            Salvar preferências
                        </Button>
                    </MotionBox>
                )}
            </Container>
        </Box>
    );
}
