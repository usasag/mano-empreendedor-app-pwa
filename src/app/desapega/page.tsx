"use client";

import { useState, useEffect } from "react";
import { Box, Flex, Text, Icon, Button, SimpleGrid } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuPlus, LuMapPin, LuTag, LuFilter, LuX } from "react-icons/lu";
import Link from "next/link";
import { useAuthStore } from "@/features/auth/store";
import { listDesapegaItems, getOrCreateChatGroup, joinChatGroup } from "@/features/desapega/services";
import type { DesapegaItem, DesapegaChatGroup, UDVRegion } from "@/types";
import { DESAPEGA_CATEGORIES } from "@/types";
import { REGIONS } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import { useRouter } from "next/navigation";
import { fetchStates, fetchCitiesByState, type IBGEState, type IBGECity } from "@/lib/ibge";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { FitImage } from "@/components/ui/fit-image";
import { formatDesapegaPrice } from "@/features/desapega/price";

const MotionBox = motion.create(Box);

export default function DesapegaPage() {
    const router = useRouter();
    const { locale, t } = useLanguage();
    const { profile } = useAuthStore();
    const [items, setItems] = useState<DesapegaItem[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [chatGroups, setChatGroups] = useState<DesapegaChatGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"items" | "chats">("items");
    const [showFilters, setShowFilters] = useState(false);

    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [states, setStates] = useState<IBGEState[]>([]);
    const [selectedState, setSelectedState] = useState<IBGEState | null>(null);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [selectedCity, setSelectedCity] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [loadingStates, setLoadingStates] = useState(false);
    const [loadingCities, setLoadingCities] = useState(false);

    useEffect(() => {
        setLoadingStates(true);
        fetchStates()
            .then(setStates)
            .catch(() => toaster.error({ title: t("desapega.stateLoadError") }))
            .finally(() => setLoadingStates(false));
    }, [t]);

    useEffect(() => {
        if (selectedState) {
            setLoadingCities(true);
            setSelectedCity("");
            setCities([]);
            fetchCitiesByState(selectedState.id)
                .then(setCities)
                .catch(() => toaster.error({ title: t("desapega.cityLoadError") }))
                .finally(() => setLoadingCities(false));
        }
    }, [selectedState, t]);

    useEffect(() => {
        loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedRegion, selectedState, selectedCity, selectedCategory]);

    const loadData = async () => {
        setLoading(true);
        try {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const effectiveRegion = selectedRegion || profile?.region;
            
            const itemsData = await listDesapegaItems({
                region: selectedRegion || undefined,
                state: selectedState?.sigla || undefined,
                city: selectedCity || undefined,
                status: "available",
                category: selectedCategory || undefined,
                limitCount: 50,
            });
            setItems(itemsData);
            
            // Group chat temporarily disabled
            // if (effectiveRegion) {
            //     const groupsData = await getChatGroupsByRegion(effectiveRegion as UDVRegion);
            //     setChatGroups(groupsData);
            // } else {
            //     setChatGroups([]);
            // }
        } catch (error) {
            console.error("Error loading desapega data:", error);
            toaster.error({ title: t("desapega.loadError") });
        } finally {
            setLoading(false);
        }
    };

    const clearFilters = () => {
        setSelectedRegion("");
        setSelectedState(null);
        setSelectedCity("");
        setCities([]);
        setSelectedCategory("");
    };

    const hasActiveFilters = selectedRegion || selectedState || selectedCity || selectedCategory;

    const handleJoinChat = (group: DesapegaChatGroup) => {
        router.push(`/desapega/chat/${group.id}`);
    };

    const handleCreateCityChat = async () => {
        if (!profile?.state || !profile?.city) {
            toaster.error({ title: t("desapega.completeProfileError") });
            return;
        }
        
        try {
            const group = await getOrCreateChatGroup({
                region: profile.region as UDVRegion,
                state: profile.state,
                stateName: profile.stateName || profile.state,
                city: profile.city,
                type: "city",
            });
            await joinChatGroup(group.id, profile.uid, profile.displayName, profile.photoURL);
            toaster.success({ title: t("desapega.joinGroupSuccess") });
            router.push(`/desapega/chat/${group.id}`);
        } catch {
            toaster.error({ title: t("desapega.loadError") });
        }
    };

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="80px">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, var(--chakra-colors-brand-secondary) 0%, var(--chakra-colors-brand-secondary-dark) 100%)"
                px="24px"
                pt="48px"
                pb="24px"
                color="white"
            >
                <Text fontSize="2xl" fontWeight="900">
                    {t("desapega.title")}
                </Text>
                <Text fontSize="sm" opacity={0.9} mt="4px">
                    {t("desapega.subtitle")}
                </Text>
            </MotionBox>

            {/* Tabs - Group chat temporarily disabled */}
            <Flex bg="bg.surface" borderBottom="1px solid" borderColor="border.default">
                <Flex flex="1" justify="center">
                    <Button
                        variant="ghost"
                        flex="1"
                        py="14px"
                        minH="44px"
                        borderRadius="0"
                        borderBottom={activeTab === "items" ? "3px solid" : "none"}
                        borderColor="brand.secondary"
                        color={activeTab === "items" ? "brand.secondary" : "fg.muted"}
                        fontWeight={activeTab === "items" ? "700" : "500"}
                        onClick={() => setActiveTab("items")}
                    >
                        <Icon as={LuTag} mr="8px" />
                        {t("desapega.tabAds")}
                    </Button>
                </Flex>
            </Flex>

            {/* Filter Toggle Button */}
            {activeTab === "items" && (
                <Flex px="16px" py="12px" gap="12px" align="center">
                    <Button
                        size="sm"
                        p={4}
                        minH="44px"
                        variant={showFilters ? "solid" : "outline"}
                        colorScheme="teal"
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        <Icon as={LuFilter} mr="6px" />
                        {t("desapega.filterBtn")}
                    </Button>
                    {hasActiveFilters && (
                        <Button
                            size="sm"
                            variant="ghost"
                            color="fg.muted"
                            minH="44px"
                            onClick={clearFilters}
                        >
                            <Icon as={LuX} mr="6px" />
                            {t("desapega.clearBtn")}
                        </Button>
                    )}
                </Flex>
            )}

            {/* Filters Panel */}
            {activeTab === "items" && showFilters && (
                <Box bg="bg.surface" px="16px" py="16px" borderBottom="1px solid" borderColor="border.default">
                    <Flex direction="column" gap="14px">
                        {/* Region Filter */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="6px">
                                {t("desapega.regionLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="12px"
                                border="1.5px solid"
                                borderColor={selectedRegion ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="18px" color="fg.muted" mr="8px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none">
                                <NativeSelectField
                                    value={selectedRegion}
                                    onChange={(e) => setSelectedRegion(e.currentTarget.value as UDVRegion | "")}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{t("desapega.allRegionsOption")}</option>
                                    {REGIONS.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* State Filter */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="6px">
                                {t("desapega.stateLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="12px"
                                border="1.5px solid"
                                borderColor={selectedState ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="18px" color="fg.muted" mr="8px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={loadingStates}>
                                <NativeSelectField
                                    value={selectedState?.id?.toString() || ""}
                                    onChange={(e) => {
                                        const state = states.find(s => s.id === Number(e.currentTarget.value));
                                        setSelectedState(state || null);
                                    }}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{loadingStates ? t("desapega.loadingStatesOption") : t("desapega.allStatesOption")}</option>
                                    {states.map((s) => (
                                        <option key={s.id} value={s.id}>{s.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* City Filter */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="6px">
                                {t("desapega.cityLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="12px"
                                border="1.5px solid"
                                borderColor={selectedCity ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="18px" color="fg.muted" mr="8px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={!selectedState || loadingCities}>
                                <NativeSelectField
                                    value={selectedCity}
                                    onChange={(e) => setSelectedCity(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">
                                        {!selectedState ? t("desapega.selectStateFirstOption") : loadingCities ? t("desapega.loadingCitiesOption") : t("desapega.allCitiesOption")}
                                    </option>
                                    {cities.map((c) => (
                                        <option key={c.id} value={c.nome}>{c.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* Category Filter */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="6px">
                                {t("desapega.categoryLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="12px"
                                border="1.5px solid"
                                borderColor={selectedCategory ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuTag} boxSize="18px" color="fg.muted" mr="8px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none">
                                <NativeSelectField
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{t("desapega.allCategoriesOption")}</option>
                                    {DESAPEGA_CATEGORIES.map((cat: string) => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>
                    </Flex>
                </Box>
            )}

            {/* Active Filters Display */}
            {activeTab === "items" && hasActiveFilters && !showFilters && (
                <Flex px="16px" pb="12px" gap="8px" wrap="wrap">
                    {selectedRegion && (
                        <Box bg="brand.secondary/10" color="brand.secondary" px="10px" py="4px" borderRadius="full" fontSize="xs" fontWeight="600">
                            {selectedRegion}
                        </Box>
                    )}
                    {selectedState && (
                        <Box bg="brand.secondary/10" color="brand.secondary" px="10px" py="4px" borderRadius="full" fontSize="xs" fontWeight="600">
                            {selectedState.nome}
                        </Box>
                    )}
                    {selectedCity && (
                        <Box bg="brand.secondary/10" color="brand.secondary" px="10px" py="4px" borderRadius="full" fontSize="xs" fontWeight="600">
                            {selectedCity}
                        </Box>
                    )}
                    {selectedCategory && (
                        <Box bg="brand.secondary/10" color="brand.secondary" px="10px" py="4px" borderRadius="full" fontSize="xs" fontWeight="600">
                            {selectedCategory}
                        </Box>
                    )}
                </Flex>
            )}

            {/* Content */}
            <Box px="16px" py="16px">
                {activeTab === "items" ? (
                    <>
                        {/* Items Grid */}
                        {loading ? (
                            <Flex justify="center" py="40px">
                                <Text color="fg.muted">{t("desapega.loadingText")}</Text>
                            </Flex>
                        ) : items.length === 0 ? (
                            <Flex direction="column" align="center" py="40px">
                                <Icon as={LuTag} boxSize="48px" color="fg.muted" mb="12px" />
                                <Text color="fg.muted" textAlign="center">
                                    {t("desapega.noAdsFound")}
                                </Text>
                                <Text fontSize="sm" color="fg.muted" mt="4px">
                                    {t("desapega.firstToAdvertise")}
                                </Text>
                            </Flex>
                        ) : (
                            <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap="12px">
                                {items.map((item) => (
                                    <Link key={item.id} href={`/desapega/item/${item.id}`}>
                                        <MotionBox
                                            bg="bg.surface"
                                            borderRadius="16px"
                                            overflow="hidden"
                                            boxShadow="sm"
                                            _hover={{ boxShadow: "md" }}
                                            whileHover={{ y: -2 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            <Box position="relative" aspectRatio={1} bg="bg.panel">
                                                {item.images[0] ? (
                                                    <>
                                                        <FitImage
                                                            src={item.images[0]}
                                                            alt={item.title}
                                                            kind="desapegaPhoto"
                                                            w="100%"
                                                            h="100%"
                                                        />
                                                        {/* Gradient overlay for better tag contrast */}
                                                        <Box
                                                            position="absolute"
                                                            top="0"
                                                            right="0"
                                                            w="50%"
                                                            h="40px"
                                                            bgGradient="linear(to-l, blackAlpha.400, transparent)"
                                                            borderTopRightRadius="16px"
                                                        />
                                                    </>
                                                ) : (
                                                    <Flex align="center" justify="center" h="100%" bg="brand.secondary/5">
                                                        <Icon as={LuTag} boxSize="40px" color="brand.secondary" opacity={0.4} />
                                                    </Flex>
                                                )}
                                                <Box
                                                    position="absolute"
                                                    top="8px"
                                                    right="8px"
                                                    bg={
                                                        item.condition === "novo"
                                                            ? "green.600"
                                                            : item.condition === "semi-novo"
                                                                ? "orange.500"
                                                                : "gray.600"
                                                    }
                                                    color="white"
                                                    px="10px"
                                                    py="3px"
                                                    borderRadius="full"
                                                    fontSize="xs"
                                                    fontWeight="700"
                                                    boxShadow="0 2px 8px rgba(0,0,0,0.4)"
                                                    backdropFilter="blur(4px)"
                                                >
                                                    {item.condition === "novo"
                                                        ? t("desapega.conditionLabelNovo")
                                                        : item.condition === "semi-novo"
                                                            ? t("desapega.conditionLabelSemiNovo")
                                                            : t("desapega.conditionLabelUsado")}
                                                </Box>
                                            </Box>
                                            <Box p="12px">
                                                <Text fontWeight="600" fontSize="sm" lineClamp={2} lineHeight="1.3" color="fg.default">
                                                    {item.title}
                                                </Text>
                                                <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                                                    {item.city}/{item.state}
                                                </Text>
                                                <Flex align="center" gap="4px" mt="4px">
                                                    <Box
                                                        bg="#115E59"
                                                        color="white"
                                                        px="8px"
                                                        py="2px"
                                                        borderRadius="full"
                                                        fontSize="xs"
                                                        fontWeight="700"
                                                    >
                                                        {formatDesapegaPrice(item, locale)}
                                                    </Box>
                                                </Flex>
                                            </Box>
                                        </MotionBox>
                                    </Link>
                                ))}
                            </SimpleGrid>
                        )}
                    </>
                ) : (
                    <>
                        {/* Chat Groups */}
                        <Button
                            w="100%"
                            bg="linear-gradient(135deg, var(--chakra-colors-brand-secondary) 0%, var(--chakra-colors-brand-secondary-dark) 100%)"
                            color="white"
                            py="14px"
                            borderRadius="14px"
                            fontWeight="700"
                            mb="16px"
                            onClick={handleCreateCityChat}
                        >
                            <Icon as={LuPlus} mr="8px" />
                            {t("desapega.createCityGroupBtn")}
                        </Button>

                        {loading ? (
                            <Flex justify="center" py="40px">
                                <Text color="fg.muted">{t("desapega.loadingText")}</Text>
                            </Flex>
                        ) : chatGroups.length === 0 ? (
                            <Flex direction="column" align="center" py="40px">
                                <Icon as={LuTag} boxSize="48px" color="fg.muted" mb="12px" />
                                <Text color="fg.muted" textAlign="center">
                                    {t("desapega.noGroupsFound")}
                                </Text>
                                <Text fontSize="sm" color="fg.muted" mt="4px">
                                    {t("desapega.createCityGroupDesc")}
                                </Text>
                            </Flex>
                        ) : (
                            <Flex direction="column" gap="12px">
                                {chatGroups.map((group) => (
                                    <Box
                                        key={group.id}
                                        bg="bg.surface"
                                        borderRadius="16px"
                                        p="16px"
                                        boxShadow="sm"
                                        cursor="pointer"
                                        onClick={() => handleJoinChat(group)}
                                        _hover={{ boxShadow: "md" }}
                                        transition="all 0.2s"
                                    >
                                        <Flex justify="space-between" align="center">
                                            <Box>
                                                <Text fontWeight="600" color="fg.default">
                                                    {group.name}
                                                </Text>
                                                <Flex align="center" gap="4px" mt="4px">
                                                    <Icon as={LuMapPin} boxSize="14px" color="fg.muted" />
                                                    <Text fontSize="sm" color="fg.muted">
                                                        {group.city}/{group.state}
                                                    </Text>
                                                </Flex>
                                            </Box>
                                            <Flex align="center" gap="4px">
                                                <Icon as={LuTag} boxSize="16px" color="brand.secondary" />
                                                <Text fontSize="sm" fontWeight="600" color="brand.secondary">
                                                    {group.memberCount}
                                                </Text>
                                            </Flex>
                                        </Flex>
                                    </Box>
                                ))}
                            </Flex>
                        )}
                    </>
                )}
            </Box>

            {/* Floating Add Button */}
            {activeTab === "items" && (
                <Link href="/desapega/new">
                    <MotionBox
                        position="fixed"
                        bottom={{ base: "calc(80px + env(safe-area-inset-bottom))", md: "24px" }}
                        right="24px"
                        bg="linear-gradient(135deg, #0F766E 0%, #115E59 100%)"
                        color="white"
                        px="20px"
                        h="52px"
                        borderRadius="full"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        gap="8px"
                        boxShadow="0 4px 20px rgba(15, 118, 110, 0.5)"
                        cursor="pointer"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        zIndex="sticky"
                    >
                        <Icon as={LuPlus} boxSize="22px" />
                        <Text fontWeight="700" fontSize="sm">{t("desapega.addItemBtn")}</Text>
                    </MotionBox>
                </Link>
            )}
        </Box>
    );
}
