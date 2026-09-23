"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Input, Badge, Button, Spinner } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuFileText, LuDownload, LuSearch, LuPlay, LuGlobe } from "react-icons/lu";
import { useEffect, useState } from "react";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { useResourcesStore } from "@/features/resources/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useAuthStore } from "@/features/auth/store";
import { listTutorials } from "@/features/tutorials/services";
import { listPlatforms } from "@/features/platforms/services";
import { TutorialList, TutorialPlayer } from "@/features/tutorials/components";
import { PlatformList } from "@/features/platforms/components";
import { Tutorial } from "@/types/tutorial";
import { Platform } from "@/types/platform";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

type TabKey = "tutoriais" | "recursos" | "plataformas";

const TABS: { key: TabKey; labelKey: string; icon: typeof LuPlay }[] = [
    { key: "tutoriais", labelKey: "resources.tabTutorials", icon: LuPlay },
    { key: "recursos", labelKey: "resources.tabResources", icon: LuFileText },
    { key: "plataformas", labelKey: "resources.tabPlatforms", icon: LuGlobe },
];

export default function ResourcesPage() {
    const { t } = useLanguage();
    const profile = useAuthStore((s) => s.profile);
    const {
        fetchResources,
        getFilteredResources,
        categoryFilter,
        searchFilter,
        setCategoryFilter,
        setSearchFilter,
        downloadResourceById,
        loadingResources,
    } = useResourcesStore();

    const [activeTab, setActiveTab] = useState<TabKey>("tutoriais");
    const [tutorials, setTutorials] = useState<Tutorial[]>([]);
    const [platforms, setPlatforms] = useState<Platform[]>([]);
    const [loadingTutorials, setLoadingTutorials] = useState(true);
    const [loadingPlatforms, setLoadingPlatforms] = useState(true);
    const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
    const [downloadingResourceId, setDownloadingResourceId] = useState<string | null>(null);

    useEffect(() => {
        fetchResources();

        listTutorials()
            .then(setTutorials)
            .catch(() => setTutorials([]))
            .finally(() => setLoadingTutorials(false));

        listPlatforms()
            .then(setPlatforms)
            .catch(() => setPlatforms([]))
            .finally(() => setLoadingPlatforms(false));
    }, [fetchResources]);

    const filteredResources = getFilteredResources();

    // Filter out adminOnly tutorials if user is not admin
    const visibleTutorials = tutorials.filter((tut) => {
        if (tut.adminOnly && profile?.role !== "administrador") return false;
        return true;
    });

    const handleDownload = async (resourceId: string, resourceName: string) => {
        setDownloadingResourceId(resourceId);
        try {
            await downloadResourceById(resourceId, resourceName);
            toaster.success({
                title: t("resources.downloadSuccessTitle"),
                description: t("resources.downloadSuccessDesc", { resourceName }),
            });
        } catch {
            toaster.error({
                title: t("resources.downloadErrorTitle"),
                description: t("resources.downloadErrorDesc"),
            });
        } finally {
            setDownloadingResourceId(null);
        }
    };

    return (
        <Box as="section" aria-label={t("resources.pageTitle")} pb="80px">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 60%, #3B82F6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Text as="h1" fontSize="2xl" fontWeight="800" mb="8px">
                    {t("resources.pageTitle")}
                </Text>
                <Text fontSize="md" opacity={0.9} maxW="600px">
                    {t("resources.pageSubtitle")}
                </Text>
            </MotionBox>

            <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={2}>
                {/* Tab Bar */}
                <MotionBox
                    {...fadeInUp}
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="6px"
                    mb="24px"
                >
                    <Flex gap="4px">
                        {TABS.map((tab) => (
                            <Flex
                                key={tab.key}
                                as="button"
                                flex="1"
                                align="center"
                                justify="center"
                                gap="6px"
                                py="12px"
                                px="12px"
                                borderRadius="14px"
                                cursor="pointer"
                                fontWeight="600"
                                fontSize="sm"
                                transition="all 0.2s"
                                bg={activeTab === tab.key ? "brand.primary" : "transparent"}
                                color={activeTab === tab.key ? "white" : "fg.muted"}
                                _hover={activeTab !== tab.key ? { bg: "bg.muted" } : undefined}
                                onClick={() => setActiveTab(tab.key)}
                            >
                                <Icon as={tab.icon} boxSize="16px" />
                                <Text display={{ base: "none", sm: "inline" }}>{t(tab.labelKey)}</Text>
                            </Flex>
                        ))}
                    </Flex>
                </MotionBox>

                {/* Tab Content */}
                {activeTab === "tutoriais" && (
                    <Box>
                        {loadingTutorials ? (
                            <Flex justify="center" py="60px">
                                <Spinner size="xl" color="brand.secondary" />
                            </Flex>
                        ) : visibleTutorials.length === 0 ? (
                            <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                                <Icon as={LuPlay} boxSize="48px" mb="16px" opacity={0.5} />
                                <Text>{t("resources.noTutorials")}</Text>
                            </Flex>
                        ) : (
                            <TutorialList tutorials={visibleTutorials} onSelect={setSelectedTutorial} />
                        )}
                    </Box>
                )}

                {activeTab === "recursos" && (
                    <Box>
                        {/* Filters */}
                        <MotionBox
                            {...fadeInUp}
                            bg="bg.surface"
                            borderRadius="20px"
                            boxShadow="card"
                            p="20px"
                            mb="24px"
                        >
                            <SimpleGrid columns={{ base: 1, md: 3 }} gap="16px">
                                <Box gridColumn={{ md: "span 2" }}>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">{t("resources.searchLabel")}</Text>
                                    <Flex align="center" bg="bg.panel" borderRadius="lg" px="12px" h="40px" border="1px solid" borderColor="border.default">
                                        <Icon as={LuSearch} color="fg.muted" mr="8px" />
                                        <Input
                                            placeholder={t("resources.searchPlaceholder")}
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
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">{t("resources.categoryLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField
                                            placeholder={t("resources.allCategories")}
                                            value={categoryFilter}
                                            paddingX={3}
                                            paddingY={1}
                                            borderRadius="lg"
                                            onChange={(e) => setCategoryFilter(e.currentTarget.value)}
                                            items={RESOURCE_CATEGORIES}
                                        />
                                    </NativeSelectRoot>
                                </Box>
                            </SimpleGrid>
                        </MotionBox>

                        {loadingResources ? (
                            <Flex justify="center" py="60px">
                                <Spinner size="xl" color="brand.secondary" />
                            </Flex>
                        ) : (
                            <>
                                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="16px">
                                    {filteredResources.map((resource, index) => (
                                        <MotionBox
                                            key={resource.id}
                                            {...fadeInUp}
                                            transition={{ delay: index * 0.1 }}
                                            bg="bg.surface"
                                            borderRadius="16px"
                                            p="20px"
                                            boxShadow="card"
                                            display="flex"
                                            flexDirection="column"
                                        >
                                            <Flex justify="space-between" align="start" mb="12px">
                                                <Badge colorPalette="teal" variant="solid" borderRadius="full" px="8px">
                                                    {resource.category}
                                                </Badge>
                                                <Badge variant="outline" borderRadius="full" px="8px" fontSize="xs">
                                                    {resource.type}
                                                </Badge>
                                            </Flex>

                                            <Flex align="start" gap="12px" mb="8px">
                                                <Flex
                                                    w="40px"
                                                    h="40px"
                                                    bg="brand.secondary/10"
                                                    borderRadius="lg"
                                                    align="center"
                                                    justify="center"
                                                    flexShrink={0}
                                                    color="brand.secondary"
                                                >
                                                    <Icon as={LuFileText} boxSize="20px" />
                                                </Flex>
                                                <Box minW={0}>
                                                    <Text fontWeight="700" fontSize="md" wordBreak="break-word">
                                                        {resource.title}
                                                    </Text>
                                                </Box>
                                            </Flex>

                                            <Text fontSize="sm" color="fg.muted" mb="20px" flex="1" pl="52px" wordBreak="break-word" whiteSpace="pre-line">
                                                {resource.description}
                                            </Text>

                                            <Button
                                                variant="outline"
                                                w="100%"
                                                onClick={() => handleDownload(resource.id, resource.title)}
                                                size="sm"
                                                loading={downloadingResourceId === resource.id}
                                                disabled={downloadingResourceId === resource.id}
                                            >
                                                <Icon as={LuDownload} mr="2px" />
                                                {t("resources.downloadBtn")}
                                            </Button>
                                        </MotionBox>
                                    ))}
                                </SimpleGrid>

                                {filteredResources.length === 0 && (
                                    <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                                        <Icon as={LuFileText} boxSize="48px" mb="16px" opacity={0.5} />
                                        <Text>{t("resources.noResources")}</Text>
                                    </Flex>
                                )}
                            </>
                        )}
                    </Box>
                )}

                {activeTab === "plataformas" && (
                    <Box>
                        {loadingPlatforms ? (
                            <Flex justify="center" py="60px">
                                <Spinner size="xl" color="brand.secondary" />
                            </Flex>
                        ) : platforms.length === 0 ? (
                            <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                                <Icon as={LuGlobe} boxSize="48px" mb="16px" opacity={0.5} />
                                <Text>{t("resources.noPlatforms")}</Text>
                            </Flex>
                        ) : (
                            <PlatformList platforms={platforms} />
                        )}
                    </Box>
                )}
            </Box>

            {/* Tutorial Player Modal */}
            <TutorialPlayer tutorial={selectedTutorial} onClose={() => setSelectedTutorial(null)} />
        </Box>
    );
}
