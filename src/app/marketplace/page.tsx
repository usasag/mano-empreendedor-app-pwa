"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Box, Flex, Text, Icon, Input, SimpleGrid, Spinner, Button } from "@chakra-ui/react";
import {
    LuStore,
    LuSearch,
    LuShoppingCart,
    LuStar,
} from "react-icons/lu";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useCartCount } from "@/features/cart/store";
import { StoreCard } from "@/features/marketplace/components/StoreCard";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { REGIONS, CATEGORIES } from "@/lib/constants";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import Link from "next/link";
import { Product } from "@/types/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { focusRingStyle } from "@/lib/accessibility";

function isProductFeatured(product: Product): boolean {
    if (!product.is_featured) return false;
    if (!product.featuredUntil) return true;
    const untilDate = product.featuredUntil instanceof Date
        ? product.featuredUntil
        : new Date(product.featuredUntil as unknown as string);
    if (isNaN(untilDate.getTime())) return true;
    return untilDate > new Date();
}

export default function MarketplacePage() {
    const { t } = useLanguage();
    const {
        marketStores,
        marketProducts,
        marketStoresTotal,
        marketProductsTotal,
        loadingMarket,
        loadingMoreStores,
        loadingMoreProducts,
        error,
        fetchMarketData,
        loadMoreStores,
        loadMoreProducts,
        regionFilter,
        categoryFilter,
        stateFilter,
        cityFilter,
        storeLocations,
        setRegionFilter,
        setCategoryFilter,
        setSearchFilter,
        setStateFilter,
        setCityFilter,
        fetchStoreLocations,
    } = useMarketplaceStore();

    const itemCount = useCartCount();
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const cartItemCount = hydrated ? itemCount : 0;

    const [searchInput, setSearchInput] = useState("");
    const [activeTab, setActiveTab] = useState<"products" | "stores">("products");

    // `?region=` is an entry point (the home page links here per region), so it
    // seeds the filter exactly once. It used to re-run on every `regionFilter`
    // change, which reverted each pick straight back to the URL's value and
    // left the dropdown stuck on whichever region the user arrived with.
    const urlRegionApplied = useRef(false);
    useEffect(() => {
        if (urlRegionApplied.current || typeof window === "undefined") return;
        urlRegionApplied.current = true;
        const regionFromUrl = new URLSearchParams(window.location.search).get("region") || "";
        if (regionFromUrl && regionFromUrl !== regionFilter) {
            setRegionFilter(regionFromUrl);
        }
    }, [regionFilter, setRegionFilter]);

    // Keep the URL in step with the filter, so the page stays shareable and a
    // reload does not snap back to the region the user originally arrived with.
    useEffect(() => {
        if (!urlRegionApplied.current || typeof window === "undefined") return;
        const url = new URL(window.location.href);
        if (regionFilter) {
            url.searchParams.set("region", regionFilter);
        } else {
            url.searchParams.delete("region");
        }
        if (url.href !== window.location.href) {
            window.history.replaceState(null, "", url);
        }
    }, [regionFilter]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setSearchFilter(searchInput);
            fetchMarketData({
                search: searchInput,
                region: regionFilter,
                category: categoryFilter,
                state: stateFilter,
                city: cityFilter,
            });
        }, 400);
        return () => clearTimeout(timeout);
    }, [searchInput, regionFilter, categoryFilter, stateFilter, cityFilter, fetchMarketData, setSearchFilter]);

    // The two location selects are built from the shops that exist, so the
    // buyer is never offered a city with nothing in it.
    useEffect(() => {
        fetchStoreLocations();
    }, [fetchStoreLocations]);

    const stateOptions = useMemo(
        () => [...new Set(storeLocations.map((l) => l.state).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b, "pt-BR")),
        [storeLocations]
    );

    const cityOptions = useMemo(
        () => [...new Set(
            storeLocations
                .filter((l) => (stateFilter ? l.state === stateFilter : true))
                .map((l) => l.city)
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b, "pt-BR")),
        [storeLocations, stateFilter]
    );

    return (
        <Box as="main" aria-label={t("marketplace.title")}>
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb={{ base: "60px", md: "56px" }}
                borderRadius={{ base: "0 0 28px 28px", md: "20px" }}
                position="relative"
            >
                <Flex justify="space-between" align="center" mb="16px">
                    <Flex align="center" gap="12px">
                        {/* Section emblem. Was a placehold.co image reading "MLPA"
                            — leftover scaffolding that also made every visitor
                            fetch from a third-party host just to draw a badge. */}
                        <Flex
                            align="center"
                            justify="center"
                            w="48px"
                            h="48px"
                            flexShrink={0}
                            borderRadius="12px"
                            bg="rgba(255,255,255,0.15)"
                            aria-hidden="true"
                        >
                            <Icon as={LuShoppingCart} boxSize="26px" color="white" />
                        </Flex>
                        <Box>
                            <Text as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="900" color="white">
                                {t("marketplace.title")}
                            </Text>
                            <Text fontSize="sm" color="whiteAlpha.800">
                                {t("marketplace.subtitle")}
                            </Text>
                        </Box>
                    </Flex>
                    <Link href="/cart">
                        <Box position="relative" p="8px" minW="44px" minH="44px" display="flex" alignItems="center" justifyContent="center" borderRadius="12px" bg="rgba(255,255,255,0.15)" cursor="pointer">
                            <Icon as={LuShoppingCart} boxSize="24px" />
                            {cartItemCount > 0 && (
                                <Flex
                                    position="absolute"
                                    top="-4px"
                                    right="-4px"
                                    bg="red.500"
                                    borderRadius="full"
                                    w="20px"
                                    h="20px"
                                    align="center"
                                    justify="center"
                                    fontSize="xs"
                                    fontWeight="700"
                                >
                                    {cartItemCount}
                                </Flex>
                            )}
                        </Box>
                    </Link>
                </Flex>

                {/* Search Bar */}
                <Flex
                    bg="rgba(255,255,255,0.15)"
                    borderRadius="16px"
                    px="14px"
                    align="center"
                    gap="10px"
                    data-tour="marketplace-search"
                >
                    <Icon as={LuSearch} boxSize="20px" opacity={0.7} />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={t("marketplace.searchPlaceholder")}
                        border="none"
                        bg="transparent"
                        py="14px"
                        px="0"
                        minH="44px"
                        color="white"
                        _focus={{ outline: "none", boxShadow: "none" }}
                        _placeholder={{ color: "rgba(255,255,255,0.6)" }}
                    />
                </Flex>
            </Box>

            {/* Filters */}
            <Box px={{ base: "16px", md: "16px" }} mt="-24px" position="relative" zIndex={1} data-tour="marketplace-filters">
                <Box bg="bg.surface" borderRadius="20px" p="16px" boxShadow="card">
                    <SimpleGrid columns={{ base: 2, md: 4 }} gap="12px">
                        <Box>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("marketplace.allRegions")}
                                    value={regionFilter}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    onChange={(e) => setRegionFilter(e.target.value)}
                                    items={REGIONS}
                                />
                            </NativeSelectRoot>
                        </Box>
                        <Box>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("marketplace.allCategories")}
                                    value={categoryFilter}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    items={CATEGORIES}
                                />
                            </NativeSelectRoot>
                        </Box>
                        {/* Shown only once shops actually have addresses. A
                            picker that opens with nothing in it reads as a
                            broken app, and until sellers fill the field in
                            there is genuinely nothing to choose. */}
                        {stateOptions.length > 0 && (
                            <Box>
                                <NativeSelectRoot size="sm">
                                    <NativeSelectField
                                        aria-label={t("marketplace.allStates")}
                                        placeholder={t("marketplace.allStates")}
                                        value={stateFilter}
                                        paddingX={3}
                                        paddingY={1}
                                        borderRadius="lg"
                                        onChange={(e) => setStateFilter(e.target.value)}
                                        items={stateOptions}
                                    />
                                </NativeSelectRoot>
                            </Box>
                        )}
                        {cityOptions.length > 0 && (
                            <Box>
                                <NativeSelectRoot size="sm">
                                    <NativeSelectField
                                        aria-label={t("marketplace.allCities")}
                                        placeholder={t("marketplace.allCities")}
                                        value={cityFilter}
                                        paddingX={3}
                                        paddingY={1}
                                        borderRadius="lg"
                                        onChange={(e) => setCityFilter(e.target.value)}
                                        items={cityOptions}
                                    />
                                </NativeSelectRoot>
                            </Box>
                        )}
                    </SimpleGrid>
                </Box>
            </Box>

            {/* Tab Selector */}
            <Box px={{ base: "16px", md: "16px" }} mt="20px">
                <Flex gap="2" bg="bg.panel" borderRadius="12px" p="8px" role="tablist">
                    <Box
                        as="button"
                        role="tab"
                        aria-selected={activeTab === "products"}
                        flex="1"
                        px="8px"
                        py="8px"
                        minH="44px"
                        borderRadius="12px"
                        bg={activeTab === "products" ? "bg.surface" : "transparent"}
                        boxShadow={activeTab === "products" ? "sm" : "none"}
                        fontWeight="600"
                        fontSize="sm"
                        color={activeTab === "products" ? "fg.default" : "fg.muted"}
                        cursor="pointer"
                        transition="all 0.2s"
                        onClick={() => setActiveTab("products")}
                        {...focusRingStyle}
                    >
                        {t("marketplace.tabProducts")}
                    </Box>
                    <Box
                        as="button"
                        role="tab"
                        aria-selected={activeTab === "stores"}
                        flex="1"
                        px="8px"
                        py="8px"
                        minH="44px"
                        borderRadius="12px"
                        bg={activeTab === "stores" ? "bg.surface" : "transparent"}
                        boxShadow={activeTab === "stores" ? "sm" : "none"}
                        fontWeight="600"
                        fontSize="sm"
                        color={activeTab === "stores" ? "fg.default" : "fg.muted"}
                        cursor="pointer"
                        transition="all 0.2s"
                        onClick={() => setActiveTab("stores")}
                        {...focusRingStyle}
                    >
                        {t("marketplace.tabStores")}
                    </Box>
                </Flex>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "16px" }} mt="20px" pb="32px">
                {loadingMarket ? (
                    <Flex justify="center" align="center" direction="column" gap="3" py="60px">
                        <Spinner size="xl" color="brand.primary" />
                        <Text fontSize="sm" color="fg.muted">{t("marketplace.loading")}</Text>
                    </Flex>
                ) : error ? (
                    <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                        <Icon as={LuStore} boxSize="48px" opacity={0.3} />
                        <Text fontWeight="600">{t("common.loadError")}</Text>
                        <Button
                            variant="outline"
                            onClick={() => fetchMarketData({
                                search: searchInput,
                                region: regionFilter,
                                category: categoryFilter,
                                state: stateFilter,
                                city: cityFilter,
                            })}
                        >
                            {t("common.retry")}
                        </Button>
                    </Flex>
                ) : activeTab === "products" ? (
                    <>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            {marketProductsTotal === 1
                                ? t("marketplace.productsFound")
                                : t("marketplace.productsFoundPlural", { count: marketProductsTotal })}
                        </Text>

                        {/* Featured Products Section */}
                        {marketProducts.filter(isProductFeatured).length > 0 && (
                            <Box mb="24px">
                                <Flex align="center" gap="8px" mb="12px">
                                    <Icon as={LuStar} boxSize="18px" color="yellow.500" />
                                    <Text fontWeight="700" fontSize="md" color="fg.default">
                                        {t("marketplace.featuredTitle")}
                                    </Text>
                                </Flex>
                                <SimpleGrid columns={{ base: 2, md: 3, lg: 4, xl: 5 }} gap="14px">
                                    {marketProducts.filter(isProductFeatured).map((product) => (
                                        <ProductCard key={product.id} product={product} showStoreName />
                                    ))}
                                </SimpleGrid>
                            </Box>
                        )}

                        {/* Regular Products */}
                        {marketProducts.filter(p => !isProductFeatured(p)).length === 0 && marketProducts.filter(isProductFeatured).length > 0 ? null : marketProducts.length === 0 ? (
                            <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                                <Icon as={LuStore} boxSize="48px" opacity={0.3} />
                                <Text fontWeight="600">{t("marketplace.noProductsFound")}</Text>
                                <Text fontSize="sm">{t("marketplace.noProductsFoundDesc")}</Text>
                            </Flex>
                        ) : (
                            <>
                                {marketProducts.filter(isProductFeatured).length > 0 && (
                                    <Flex align="center" gap="8px" mb="12px">
                                        <Text fontWeight="700" fontSize="md" color="fg.default">
                                            {t("marketplace.allProductsTitle")}
                                        </Text>
                                    </Flex>
                                )}
                                <SimpleGrid columns={{ base: 2, md: 3, lg: 4, xl: 5 }} gap="14px">
                                    {marketProducts.filter(p => !isProductFeatured(p)).map((product) => (
                                        <ProductCard key={product.id} product={product} showStoreName />
                                    ))}
                                </SimpleGrid>
                            </>
                        )}

                        {marketProducts.length < marketProductsTotal && (
                            <Flex justify="center" mt="24px">
                                <Button variant="outline" onClick={loadMoreProducts} loading={loadingMoreProducts}>
                                    {t("marketplace.loadMoreProducts")}
                                </Button>
                            </Flex>
                        )}
                    </>
                ) : (
                    <>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            {marketStoresTotal === 1
                                ? t("marketplace.storesFound")
                                : t("marketplace.storesFoundPlural", { count: marketStoresTotal })}
                        </Text>
                        {marketStores.length === 0 ? (
                            <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                                <Icon as={LuStore} boxSize="48px" opacity={0.3} />
                                <Text fontWeight="600">{t("marketplace.noStoresFound")}</Text>
                                <Text fontSize="sm">{t("marketplace.noStoresFoundDesc")}</Text>
                            </Flex>
                        ) : (
                            <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 4 }} gap="14px">
                                {marketStores.map((store) => (
                                    <StoreCard key={store.id} store={store} />
                                ))}
                            </SimpleGrid>
                        )}

                        {marketStores.length < marketStoresTotal && (
                            <Flex justify="center" mt="24px">
                                <Button variant="outline" onClick={loadMoreStores} loading={loadingMoreStores}>
                                    {t("marketplace.loadMoreStores")}
                                </Button>
                            </Flex>
                        )}
                    </>
                )}
            </Box>
        </Box>
    );
}
