"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Input, Badge, Button, Spinner } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuCalendar, LuCalendarOff, LuMapPin, LuSearch } from "react-icons/lu";
import { useEffect, useState } from "react";
import { REGIONS, EVENT_CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { useEventsStore } from "@/features/events/store";
import { hasEventPassed } from "@/features/events/utils";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatDateShort } from "@/lib/i18n/format";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

export default function EventsPage() {
    const user = useAuthStore((state) => state.user);
    const { locale, t } = useLanguage();
    const {
        fetchEvents,
        events,
        getFilteredEvents,
        regionFilter,
        categoryFilter,
        searchFilter,
        setRegionFilter,
        setCategoryFilter,
        setSearchFilter,
        registerUserForEvent,
        fetchUserRegistrations,
        isUserRegisteredForEvent,
        loadingEvents,
        loadingRegistrations,
        error,
    } = useEventsStore();
    const [pendingEventId, setPendingEventId] = useState<string | null>(null);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    useEffect(() => {
        if (!user?.uid) return;
        if (!events.length) return;
        fetchUserRegistrations(user.uid);
    }, [user?.uid, events.length, fetchUserRegistrations]);

    const filteredEvents = getFilteredEvents();

    const handleRegister = async (eventId: string, eventName: string) => {
        if (!user) {
            toaster.error({
                title: t("events.authRequiredTitle"),
                description: t("events.authRequiredDesc"),
            });
            return;
        }

        if (isUserRegisteredForEvent(eventId)) {
            toaster.info({
                title: t("events.alreadyRegisteredTitle"),
                description: t("events.alreadyRegisteredDesc", { eventName }),
            });
            return;
        }

        try {
            setPendingEventId(eventId);
            await registerUserForEvent(user.uid, eventId, eventName);
            toaster.success({
                title: t("events.successTitle"),
                description: t("events.successDesc", { eventName }),
            });
        } catch {
            toaster.error({
                title: t("events.errorTitle"),
                description: t("events.errorDesc"),
            });
        } finally {
            setPendingEventId(null);
        }
    };

    return (
        <Box as="section" aria-label={t("events.title")} pb="80px">
            <MotionBox
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Text as="h1" fontSize="2xl" fontWeight="800" mb="8px">
                    {t("events.title")}
                </Text>
                <Text fontSize="md" opacity={0.9} maxW="600px">
                    {t("events.subtitle")}
                </Text>
            </MotionBox>

            <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={2}>
                 <MotionBox
                    {...fadeInUp}
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="20px"
                    mb="24px"
                >
                    <SimpleGrid columns={{ base: 1, md: 3 }} gap="16px">
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">{t("events.searchLabel")}</Text>
                            <Flex align="center" bg="bg.panel" borderRadius="lg" px="12px" h="40px" border="1px solid" borderColor="border.default">
                                <Icon as={LuSearch} color="fg.muted" mr="8px" />
                                <Input
                                    placeholder={t("events.searchPlaceholder")}
                                    value={searchFilter}
                                    onChange={(e) => setSearchFilter(e.target.value)}
                                    fontSize="sm"
                                    h="full"
                                    border="none"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    padding="0"
                                />
                            </Flex>
                        </Box>
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">{t("events.regionLabel")}</Text>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("events.allRegions")}
                                    value={regionFilter}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    onChange={(e) => setRegionFilter(e.currentTarget.value)}
                                    items={REGIONS}
                                />
                            </NativeSelectRoot>
                        </Box>
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">{t("events.categoryLabel")}</Text>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("events.allCategories")}
                                    value={categoryFilter}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    onChange={(e) => setCategoryFilter(e.currentTarget.value)}
                                    items={EVENT_CATEGORIES}
                                />
                            </NativeSelectRoot>
                        </Box>
                    </SimpleGrid>
                </MotionBox>

                {loadingEvents ? (
                    <Flex justify="center" py="60px">
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : (
                    <>
                        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="16px">
                    {filteredEvents.map((event, index) => (
                        <MotionBox
                            key={event.id}
                            {...fadeInUp}
                            transition={{ delay: index * 0.1 }}
                            bg="bg.surface"
                            borderRadius="16px"
                            p="20px"
                            boxShadow="card"
                            display="flex"
                            flexDirection="column"
                        >
                            <Flex justify="space-between" align="start" mb="12px" gap="8px">
                                <Badge
                                    colorPalette={hasEventPassed(event) ? "gray" : "blue"}
                                    variant="solid"
                                    borderRadius="full"
                                    px="8px"
                                >
                                    {event.category}
                                </Badge>
                                <Flex align="center" gap="6px" flexShrink={0}>
                                    {hasEventPassed(event) && (
                                        <Badge colorPalette="gray" variant="subtle" borderRadius="full" px="8px">
                                            {t("events.finished")}
                                        </Badge>
                                    )}
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted">
                                        {event.region}
                                    </Text>
                                </Flex>
                            </Flex>

                            <Text fontWeight="700" fontSize="lg" mb="8px" wordBreak="break-word">
                                {event.title}
                            </Text>

                            <Text fontSize="sm" color="fg.muted" mb="16px" flex="1" wordBreak="break-word" whiteSpace="pre-line">
                                {event.description}
                            </Text>

                            <Box borderTop="1px solid" borderColor="border.default" pt="16px" mt="auto">
                                <Flex align="center" gap="8px" mb="8px" color="fg.muted">
                                    <Icon as={LuCalendar} boxSize="16px" />
                                    <Text fontSize="sm">{formatDateShort(event.date, locale)} {t("events.atTimeConnector")} {event.time}</Text>
                                </Flex>
                                <Flex align="center" gap="8px" mb="16px" color="fg.muted">
                                    <Icon as={LuMapPin} boxSize="16px" />
                                    <Text fontSize="sm">{event.location}</Text>
                                </Flex>

                                {hasEventPassed(event) ? (
                                    /* A past event cannot be joined, and saying so
                                       plainly beats a greyed-out button the reader
                                       has to interpret. */
                                    <Flex
                                        align="center"
                                        justify="center"
                                        gap="8px"
                                        w="100%"
                                        py="10px"
                                        borderRadius="lg"
                                        bg="bg.muted"
                                        borderWidth="1px"
                                        borderColor="border.default"
                                    >
                                        <Icon as={LuCalendarOff} boxSize="16px" color="fg.muted" />
                                        <Text fontSize="sm" fontWeight="600" color="fg.muted">
                                            {t("events.registrationsClosed")}
                                        </Text>
                                    </Flex>
                                ) : (
                                    <Button
                                        w="100%"
                                        colorPalette="blue"
                                        variant={isUserRegisteredForEvent(event.id) ? "outline" : "solid"}
                                        disabled={
                                            isUserRegisteredForEvent(event.id) ||
                                            (pendingEventId === event.id) ||
                                            loadingRegistrations
                                        }
                                        loading={pendingEventId === event.id}
                                        onClick={() => handleRegister(event.id, event.title)}
                                    >
                                        {isUserRegisteredForEvent(event.id) ? t("events.registered") : t("events.register")}
                                    </Button>
                                )}
                                {isUserRegisteredForEvent(event.id) && !hasEventPassed(event) && (
                                    <Text mt="8px" fontSize="sm" color="green.600" fontWeight="600">
                                        {t("events.registrationConfirmed")}
                                    </Text>
                                )}
                                {isUserRegisteredForEvent(event.id) && hasEventPassed(event) && (
                                    <Text mt="8px" fontSize="xs" color="fg.muted">
                                        {t("events.attendedNote")}
                                    </Text>
                                )}
                            </Box>
                        </MotionBox>
                    ))}
                </SimpleGrid>

                {error ? (
                    <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                        <Icon as={LuCalendar} boxSize="48px" mb="16px" opacity={0.5} />
                        <Text mb="16px">{t("common.loadError")}</Text>
                        <Button colorPalette="blue" onClick={() => fetchEvents()}>
                            {t("common.retry")}
                        </Button>
                    </Flex>
                ) : filteredEvents.length === 0 && (
                    <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                        <Icon as={LuCalendar} boxSize="48px" mb="16px" opacity={0.5} />
                        <Text>{t("events.noEvents")}</Text>
                    </Flex>
                )}
                    </>
                )}
            </Box>
        </Box>
    );
}
