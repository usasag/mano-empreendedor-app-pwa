"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import { Box, Flex, Text, Icon, SimpleGrid, Spinner, Badge } from "@chakra-ui/react";
import { FitImage } from "@/components/ui/fit-image";
import { motion } from "framer-motion";
import {
    LuStore,
    LuMapPin,
    LuStar,
    LuArrowLeft,
    LuShoppingCart,
    LuPhone,
} from "react-icons/lu";
import Link from "next/link";
import { getStore, listStoreProducts } from "@/features/marketplace/services";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { useCartCount } from "@/features/cart/store";
import { Store, Product } from "@/types/store";
import { formatStoreLocation } from "@/features/marketplace/utils/formatStoreLocation";
import { createLogger } from "@/lib/logger";
import { useAuthStore } from "@/features/auth/store";
import { ReviewsSection } from "@/features/reviews/components";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { focusRingStyleOnDark } from "@/lib/accessibility";

const log = createLogger("store-detail");

const MotionBox = motion.create(Box);

export default function StoreDetailPage() {
    const { t } = useLanguage();
    const params = useParams();
    const storeId = params.storeId as string;
    const [store, setStore] = useState<Store | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const itemCount = useCartCount();
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const cartItemCount = hydrated ? itemCount : 0;
    const { user, profile } = useAuthStore();
    const prefersReduced = useReducedMotion();

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const [storeData, productsData] = await Promise.all([
                    getStore(storeId),
                    listStoreProducts(storeId),
                ]);
                setStore(storeData);
                setProducts(productsData);
            } catch (error) {
                log.error("Error fetching store:", error);
            } finally {
                setLoading(false);
            }
        }
        if (storeId) fetchData();
    }, [storeId]);

    if (loading) {
        return (
            <Flex justify="center" align="center" minH="60vh">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // A store only becomes public after the FINAL review. Until then a direct
    // link would expose a shop its owner is still assembling — the owner and
    // administrators keep access, since reviewing it is the whole point.
    const canPreview = Boolean(
        store && (store.ownerId === user?.uid || profile?.role === "administrador")
    );
    const isPubliclyVisible = store?.status === "approved" || canPreview;

    if (!store || !isPubliclyVisible) {
        return (
            <Flex direction="column" align="center" justify="center" minH="60vh" gap="16px">
                <Icon as={LuStore} boxSize="64px" color="fg.muted" opacity={0.3} />
                <Text fontSize="xl" fontWeight="700" color="fg.default">{t("marketplace.storeNotFound")}</Text>
                <Link href="/marketplace">
                    <Text color="brand.primary" fontWeight="600">{t("marketplace.backToMarketplace")}</Text>
                </Link>
            </Flex>
        );
    }

    return (
        <Box as="main">
            {/* Store Header / Cover */}
            <Box position="relative">
                <Box
                    {...(store.coverImage
                        ? { aspectRatio: 16 / 9, maxH: { md: "380px" } }
                        : { h: { base: "180px", md: "240px" } })}
                    bg="brand.primary" position="relative" overflow="hidden"
                    borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}>
                    {store.coverImage ? (
                        <FitImage src={store.coverImage} alt={store.name} kind="storeCover" w="100%" h="100%" loading="eager" />
                    ) : (
                        <Flex w="100%" h="100%" align="center" justify="center"
                            bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)">
                            <Icon as={LuStore} boxSize="80px" color="white" opacity={0.2} />
                        </Flex>
                    )}

                    <Flex position="absolute" top="16px" left="16px" right="16px" justify="space-between">
                        <Link href="/marketplace" aria-label={t("marketplace.backBtnAriaLabel")}>
                            <Flex align="center" gap="6px" bg="rgba(0,0,0,0.3)" px="12px" minH="44px" borderRadius="12px" color="white" cursor="pointer" {...focusRingStyleOnDark}>
                                <Icon as={LuArrowLeft} boxSize="18px" />
                                <Text fontSize="sm" fontWeight="500">{t("marketplace.backBtn")}</Text>
                            </Flex>
                        </Link>
                        <Link href="/cart">
                            <Flex position="relative" w="44px" h="44px" align="center" justify="center" borderRadius="12px" bg="rgba(0,0,0,0.3)" color="white" cursor="pointer" aria-label={t("navigation.cart")}>
                                <Icon as={LuShoppingCart} boxSize="20px" />
                                {cartItemCount > 0 && (
                                    <Flex position="absolute" top="-4px" right="-4px" bg="red.500" borderRadius="full"
                                        w="18px" h="18px" align="center" justify="center" fontSize="xs" fontWeight="700" color="white">
                                        {cartItemCount}
                                    </Flex>
                                )}
                            </Flex>
                        </Link>
                    </Flex>
                </Box>

                <Box position="absolute" bottom="-30px" left="20px">
                    <Box w="72px" h="72px" borderRadius="20px" bg="bg.surface" p="3px" boxShadow="lg">
                        <Box w="100%" h="100%" borderRadius="17px" overflow="hidden" bg="bg.panel">
                            {store.logoImage ? (
                                <FitImage src={store.logoImage} alt={store.name} kind="storeLogo" w="100%" h="100%" loading="eager" />
                            ) : (
                                <Flex w="100%" h="100%" align="center" justify="center">
                                    <Icon as={LuStore} boxSize="28px" color="fg.muted" />
                                </Flex>
                            )}
                        </Box>
                    </Box>
                </Box>
            </Box>

            {/* Store Info */}
            <Box px={{ base: "20px", md: "32px" }} pt="40px">
                <Flex justify="space-between" align="start">
                    <Box>
                        <Text as="h1" fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color="fg.default">
                            {store.name}
                        </Text>
                        <Flex align="center" gap="6px" mt="4px" color="fg.muted" fontSize="sm">
                            <Icon as={LuMapPin} boxSize="14px" />
                            <Text>{formatStoreLocation(store)}</Text>
                        </Flex>
                    </Box>
                    {store.rating_avg > 0 && (
                        <Flex align="center" gap="4px" bg="bg.panel" px="10px" py="4px" borderRadius="lg">
                            <Icon as={LuStar} boxSize="16px" color="orange.400" />
                            <Text fontWeight="700" color="fg.default">{store.rating_avg.toFixed(1)}</Text>
                            <Text fontSize="xs" color="fg.muted">({store.rating_count})</Text>
                        </Flex>
                    )}
                </Flex>

                <Text mt="12px" color="fg.muted" fontSize="sm" lineHeight="1.6">
                    {store.description}
                </Text>

                {store.categories?.length > 0 && (
                    <Flex gap="8px" mt="12px" flexWrap="wrap">
                        {store.categories.map((cat) => (
                            <Badge key={cat} colorPalette="blue" variant="subtle" borderRadius="full" px="10px">
                                {cat}
                            </Badge>
                        ))}
                    </Flex>
                )}

                {store.whatsappPhone && (
                    <Flex align="center" gap="6px" mt="12px" color="green.600" fontSize="sm">
                        <Icon as={LuPhone} boxSize="14px" />
                        <Text fontWeight="500">{t("marketplace.whatsappAvailable")}</Text>
                    </Flex>
                )}
            </Box>

            {/* Reviews Section */}
            <Box px={{ base: "16px", md: "32px" }} mt="24px">
                <ReviewsSection
                    targetId={store.id}
                    targetType="store"
                    currentUserId={user?.uid}
                    currentUser={profile ? {
                        uid: profile.uid,
                        displayName: profile.displayName,
                        email: profile.email,
                        phone: profile.phone,
                        photoURL: profile.photoURL,
                    } : undefined}
                />
            </Box>

            {/* Products */}
            <Box px={{ base: "16px", md: "32px" }} mt="28px" pb="32px">
                <Text as="h2" fontSize="lg" fontWeight="700" color="fg.default" mb="16px">
                    {t("marketplace.productsTitle", { count: products.length })}
                </Text>

                {products.length === 0 ? (
                    <MotionBox
                        {...(prefersReduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 } })}
                        transition={prefersReduced ? { duration: 0 } : undefined}
                        bg="bg.surface"
                        borderRadius="20px"
                        p="40px"
                        textAlign="center"
                        boxShadow="card"
                    >
                        <Icon as={LuStore} boxSize="48px" color="fg.muted" opacity={0.3} mb="12px" />
                        <Text fontWeight="600" color="fg.muted">{t("marketplace.emptyStore")}</Text>
                    </MotionBox>
                ) : (
                    <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap="14px">
                        {products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </SimpleGrid>
                )}
            </Box>
        </Box>
    );
}
