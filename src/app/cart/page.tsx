"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Container,
    Flex,
    Text,
    Button,
    Icon,
    Badge,
    Separator,
} from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LuShoppingCart,
    LuTrash2,
    LuPlus,
    LuMinus,
    LuMessageCircle,
    LuArrowLeft,
    LuStore,
    LuGraduationCap,
} from "react-icons/lu";
import Link from "next/link";
import { useCartStore, generateWhatsAppMessage, openWhatsApp } from "@/features/cart/store";
import { useAuthStore } from "@/features/auth/store";
import { getStore } from "@/features/marketplace/services";
import { toaster } from "@/components/ui/toaster";
import { FitImage } from "@/components/ui/fit-image";
import { createLogger } from "@/lib/logger";
import { analyticsTracker } from "@/lib/analytics/tracker";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const log = createLogger("cart");
import type { CartByStore } from "@/types/store";
import { formatProductPrice, hasPriceOnRequest, isPriceOnRequest, lineTotal } from "@/features/marketplace/price";

const MotionBox = motion.create(Box);

const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export default function CartPage() {
    const { user, profile } = useAuthStore();
    const { t, locale } = useLanguage();
    const {
        items,
        removeItem,
        updateQuantity,
        clearCart,
        clearStoreItems,
        courseItems,
        removeCourseItem,
        getItemCount,
        getTotalPrice,
        getCartByStore,
    } = useCartStore();

    const [storePhones, setStorePhones] = useState<Record<string, string>>({});
    const [loadingPhones, setLoadingPhones] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Fetch WhatsApp phones for each store in the cart
    useEffect(() => {
        if (!mounted || items.length === 0) return;

        const cartByStore = getCartByStore();
        const storeIds = cartByStore.map((s) => s.storeId);
        const missingIds = storeIds.filter((id) => !storePhones[id]);

        if (missingIds.length === 0) return;

        setLoadingPhones(true);
        Promise.all(missingIds.map((id) => getStore(id)))
            .then((stores) => {
                const newPhones: Record<string, string> = { ...storePhones };
                stores.forEach((store) => {
                    if (store) {
                        newPhones[store.id] = store.whatsappPhone || "";
                    }
                });
                setStorePhones(newPhones);
            })
            .catch((err) => log.error("Failed to fetch store phones:", err))
            .finally(() => setLoadingPhones(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mounted, items.length]);

    const handleSendWhatsApp = (storeGroup: CartByStore) => {
        const phone = storePhones[storeGroup.storeId];
        if (!phone) {
            toaster.error({
                title: t("cart.whatsappNotAvailableTitle"),
                description: t("cart.whatsappNotAvailableDesc"),
            });
            return;
        }

        const buyerName = profile?.displayName || user?.displayName || "Cliente";
        const message = generateWhatsAppMessage(storeGroup.storeName, storeGroup.items, buyerName);
        openWhatsApp(phone, message);

        const totalValue = storeGroup.items.reduce(
            (total, item) => total + lineTotal(item.product, item.quantity),
            0
        );
        const itemCount = storeGroup.items.reduce((total, item) => total + item.quantity, 0);

        void analyticsTracker.purchaseIntent(storeGroup.storeId, totalValue, itemCount, {
            userId: user?.uid,
            userEmail: profile?.email,
            userRole: profile?.role,
            region: profile?.region,
        }, storeGroup.storeName, {
            items: storeGroup.items.map((cartItem) => ({
                productId: cartItem.product.id,
                title: cartItem.product.title,
                category: cartItem.product.tags?.[0] || "Sem categoria",
                quantity: cartItem.quantity,
                // Zero for a to-be-agreed item, so sales metrics never count a
                // price nobody has settled on yet.
                unitPrice: isPriceOnRequest(cartItem.product) ? 0 : cartItem.product.price,
                subtotal: lineTotal(cartItem.product, cartItem.quantity),
            })),
        });

        toaster.success({
            title: t("cart.orderSentTitle"),
            description: t("cart.orderSentDesc", { storeName: storeGroup.storeName }),
        });

        // Clear items from this store after sending
        clearStoreItems(storeGroup.storeId);
    };

    if (!mounted) return null;

    const cartByStore = getCartByStore();
    const itemCount = getItemCount();
    const totalPrice = getTotalPrice();
    const productsItemCount = items.reduce((total, item) => total + item.quantity, 0);
    const coursesItemCount = courseItems.length;

    return (
        <Box pb="calc(190px + env(safe-area-inset-bottom))">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.lg">
                    <Flex align="center" gap={3} mb={2}>
                        <Link href="/marketplace">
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
                            {t("cart.title")}
                        </Text>
                    </Flex>
                        <Text fontSize="sm" opacity={0.85}>
                            {itemCount === 0
                            ? t("cart.subtitleEmpty")
                            : itemCount === 1
                                ? t("cart.subtitleItems", { count: itemCount })
                                : t("cart.subtitleItemsPlural", { count: itemCount })}
                        </Text>
                </Container>
            </Box>

            <Container maxW="container.lg" px={4} mt="-30px" position="relative" zIndex={1}>
                {itemCount === 0 ? (
                    /* Empty Cart State */
                    <MotionBox
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="xl"
                        boxShadow="sm"
                        p={10}
                        textAlign="center"
                    >
                        <Icon as={LuShoppingCart} boxSize="64px" color="fg.muted" mb={4} />
                        <Text fontSize="xl" fontWeight="bold" color="fg.default" mb={2}>
                            {t("cart.emptyTitle")}
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            {t("cart.emptyDesc")}
                        </Text>
                        <Link href="/marketplace">
                            <Button
                                bg="brand.primary"
                                color="white"
                                padding={6}
                                borderRadius={10}
                                _hover={{ bg: "brand.primary.dark" }}
                                size="lg"
                            >
                                <Icon as={LuStore} />
                                {t("cart.exploreBtn")}
                            </Button>
                        </Link>
                    </MotionBox>
                ) : (
                    /* Cart with items */
                        <Flex direction={{ base: "column", lg: "row" }} gap={6}>
                            {/* Cart Items by Store */}
                            <Box flex="2">
                                {coursesItemCount > 0 && (
                                    <MotionBox
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        bg="bg.surface"
                                        borderRadius="xl"
                                        boxShadow="sm"
                                        overflow="hidden"
                                        mb={4}
                                    >
                                        <Flex px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default" align="center" justify="space-between">
                                            <Flex align="center" gap={2}>
                                                <Icon as={LuGraduationCap} color="brand.primary" />
                                                <Text fontWeight="700">{t("cart.coursesLabel", { count: coursesItemCount })}</Text>
                                            </Flex>
                                        </Flex>

                                        {courseItems.map((course, idx) => (
                                            <Box key={course.courseId}>
                                                <Flex px={5} py={4} align="center" justify="space-between" gap={3} wrap="wrap">
                                                    <Box flex="1" minW="220px">
                                                        <Text fontWeight="600" fontSize="sm">{course.title}</Text>
                                                        <Text fontSize="xs" color="fg.muted">{t("cart.providerLabel", { name: course.providerName })}</Text>
                                                        <Text fontSize="sm" color="brand.primary" fontWeight="700" mt={1}>{formatCurrency(course.price)}</Text>
                                                    </Box>
                                                    <Flex gap={2}>
                                                        {course.providerWhatsApp && (
                                                            <Button
                                                                size="sm"
                                                                bg="#25D366"
                                                                color="white"
                                                                _hover={{ bg: "#1DA851" }}
                                                                px={4}
                                                                borderRadius="xl"
                                                                onClick={() => {
                                                                    const buyerName = profile?.displayName || user?.displayName || "Cliente";
                                                                    const message = `Olá! Sou *${buyerName}* e tenho interesse no curso *${course.title}* (${formatCurrency(course.price)}). Podemos alinhar pagamento e liberação?`;
                                                                    openWhatsApp(course.providerWhatsApp || "", message);
                                                                }}
                                                            >
                                                                <Icon as={LuMessageCircle} /> {t("cart.whatsappBtn")}
                                                            </Button>
                                                        )}
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            colorPalette="red"
                                                            px={4}
                                                            borderRadius="xl"
                                                            onClick={() => removeCourseItem(course.courseId)}
                                                        >
                                                            <Icon as={LuTrash2} /> {t("cart.removeBtn")}
                                                        </Button>
                                                    </Flex>
                                                </Flex>
                                                {idx < courseItems.length - 1 && <Separator mx={5} />}
                                            </Box>
                                        ))}
                                    </MotionBox>
                                )}

                                {productsItemCount > 0 && (
                                    <Box mt={coursesItemCount > 0 ? 0 : "48px"} mb={3}>
                                        <Text fontSize="sm" fontWeight="700" color="fg.muted">{t("cart.productsLabel", { count: productsItemCount })}</Text>
                                    </Box>
                                )}

                                <AnimatePresence mode="popLayout">
                                    {cartByStore.map((storeGroup, storeIdx) => (
                                    <MotionBox
                                        key={storeGroup.storeId}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -100 }}
                                        transition={{ delay: storeIdx * 0.1 }}
                                        bg="bg.surface"
                                        borderRadius="xl"
                                        boxShadow="sm"
                                        overflow="hidden"
                                        mb={4}
                                    >
                                        {/* Store Header */}
                                        <Flex
                                            align="center"
                                            justify="space-between"
                                            px={5}
                                            py={4}
                                            bg="bg.panel"
                                            borderBottom="1px solid"
                                            borderColor="border.default"
                                        >
                                            <Flex align="center" gap={3}>
                                                <Flex
                                                    w="36px"
                                                    h="36px"
                                                    borderRadius="10px"
                                                    bg="brand.primary/10"
                                                    align="center"
                                                    justify="center"
                                                >
                                                    <Icon as={LuStore} boxSize="18px" color="brand.primary" />
                                                </Flex>
                                                <Box>
                                                    <Text fontWeight="700" fontSize="sm">
                                                        {storeGroup.storeName}
                                                    </Text>
                                                    {storePhones[storeGroup.storeId] ? (
                                                        <Text fontSize="xs" color="green.600">
                                                            {t("cart.whatsappAvailable")}
                                                        </Text>
                                                    ) : (
                                                        <Text fontSize="xs" color="fg.muted">
                                                            {loadingPhones ? t("cart.loadingText") : t("cart.whatsappNotConfigured")}
                                                        </Text>
                                                    )}
                                                </Box>
                                            </Flex>
                                            <Button
                                                variant="ghost"
                                                size="xs"
                                                color="red.500"
                                                _hover={{ bg: "red.50" }}
                                                onClick={() => clearStoreItems(storeGroup.storeId)}
                                            >
                                                <Icon as={LuTrash2} />
                                                {t("cart.clearBtn")}
                                            </Button>
                                        </Flex>

                                        {/* Items */}
                                        {storeGroup.items.map((item, idx) => (
                                            <Box key={item.product.id}>
                                                <Flex px={5} py={4} gap={3} direction={{ base: "column", md: "row" }} align={{ base: "stretch", md: "center" }}>
                                                    <Flex gap={4} align="center" flex="1" minW={0}>
                                                        {/* Product Image */}
                                                        <Box
                                                            w="70px"
                                                            h="70px"
                                                            borderRadius="12px"
                                                            overflow="hidden"
                                                            bg="bg.panel"
                                                            flexShrink={0}
                                                        >
                                                            {item.product.images?.[0] ? (
                                                                <FitImage
                                                                    src={item.product.images[0]}
                                                                    alt={item.product.title}
                                                                    kind="productPhoto"
                                                                    w="100%"
                                                                    h="100%"
                                                                />
                                                            ) : (
                                                                <Flex
                                                                    w="100%"
                                                                    h="100%"
                                                                    align="center"
                                                                    justify="center"
                                                                >
                                                                    <Icon as={LuStore} boxSize="24px" color="fg.muted" />
                                                                </Flex>
                                                            )}
                                                        </Box>

                                                        {/* Product Info */}
                                                        <Box flex="1" minW={0}>
                                                            <Text
                                                                fontWeight="600"
                                                                fontSize="sm"
                                                                lineClamp={{ base: "unset", md: 1 }}
                                                                whiteSpace="normal"
                                                                mb={1}
                                                            >
                                                                {item.product.title}
                                                            </Text>
                                                            <Text
                                                                fontWeight="700"
                                                                fontSize="md"
                                                                color="brand.primary"
                                                            >
                                                                {formatProductPrice(item.product, locale)}
                                                            </Text>
                                                        </Box>
                                                    </Flex>

                                                    <Flex align="center" justify={{ base: "space-between", md: "flex-end" }} gap={3} w={{ base: "100%", md: "auto" }}>
                                                        {/* Quantity Controls */}
                                                        <Flex align="center" gap={2}>
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                borderRadius="full"
                                                                onClick={() =>
                                                                    updateQuantity(item.product.id, item.quantity - 1)
                                                                }
                                                                p={1}
                                                                minW="28px"
                                                                h="28px"
                                                            >
                                                                <Icon as={LuMinus} boxSize="14px" />
                                                            </Button>
                                                            <Text
                                                                fontWeight="700"
                                                                fontSize="sm"
                                                                minW="24px"
                                                                textAlign="center"
                                                            >
                                                                {item.quantity}
                                                            </Text>
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                borderRadius="full"
                                                                onClick={() =>
                                                                    updateQuantity(item.product.id, item.quantity + 1)
                                                                }
                                                                p={1}
                                                                minW="28px"
                                                                h="28px"
                                                            >
                                                                <Icon as={LuPlus} boxSize="14px" />
                                                            </Button>
                                                        </Flex>

                                                        {/* Remove Button */}
                                                        <Button
                                                            variant="ghost"
                                                            size="xs"
                                                            color="red.400"
                                                            _hover={{ color: "red.600", bg: "red.50" }}
                                                            onClick={() => removeItem(item.product.id)}
                                                            p={1}
                                                            minW="44px"
                                                            minH="44px"
                                                            aria-label={t("cart.removeBtn")}
                                                        >
                                                            <Icon as={LuTrash2} boxSize="16px" />
                                                        </Button>
                                                    </Flex>
                                                </Flex>
                                                {idx < storeGroup.items.length - 1 && (
                                                    <Separator mx={5} />
                                                )}
                                            </Box>
                                        ))}

                                        {/* Store Subtotal + WhatsApp Button */}
                                        <Box px={5} py={4} bg="bg.panel" borderTop="1px solid" borderColor="border.default">
                                            <Flex justify="space-between" align="center" mb={3}>
                                                <Text fontSize="sm" color="fg.muted">
                                                    {storeGroup.items.reduce((a, b) => a + b.quantity, 0) === 1
                                                        ? t("cart.subtotalLabelSingle")
                                                        : t("cart.subtotalLabel", { count: storeGroup.items.reduce((a, b) => a + b.quantity, 0) })}
                                                </Text>
                                                <Text fontWeight="700" fontSize="lg" color="fg.default">
                                                    {formatCurrency(
                                                        storeGroup.items.reduce(
                                                            (total, item) => total + lineTotal(item.product, item.quantity),
                                                            0
                                                        )
                                                    )}
                                                </Text>
                                            </Flex>
                                            {/* Say why the total is lower than the
                                                list of items suggests. */}
                                            {hasPriceOnRequest(storeGroup.items) && (
                                                <Text fontSize="xs" color="fg.muted" mb={3}>
                                                    {t("cart.priceOnRequestNote")}
                                                </Text>
                                            )}
                                            <Button
                                                w="100%"
                                                bg="#25D366"
                                                color="white"
                                                _hover={{ bg: "#1DA851" }}
                                                size="lg"
                                                borderRadius="xl"
                                                onClick={() => handleSendWhatsApp(storeGroup)}
                                                disabled={!storePhones[storeGroup.storeId] || loadingPhones}
                                            >
                                                <Icon as={LuMessageCircle} />
                                                {t("cart.sendOrderBtn")}
                                            </Button>
                                        </Box>
                                    </MotionBox>
                                    ))}
                                </AnimatePresence>
                            </Box>

                            {/* Order Summary (Desktop) */}
                            <Box
                                flex="1"
                                display={{ base: "none", lg: "block" }}
                                position="sticky"
                                top="20px"
                                alignSelf="flex-start"
                            >
                                <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" p={6}>
                                    <Text fontWeight="700" fontSize="lg" mb={4}>
                                        {t("cart.orderSummaryTitle")}
                                    </Text>

                                    <Flex direction="column" gap={3} mb={4}>
                                        {courseItems.map((course) => (
                                            <Flex key={course.courseId} justify="space-between" fontSize="sm">
                                                <Text color="fg.muted" lineClamp={1} maxW="60%">{t("cart.courseSummaryLabel", { title: course.title })}</Text>
                                                <Text fontWeight="600">{formatCurrency(course.price)}</Text>
                                            </Flex>
                                        ))}
                                        {cartByStore.map((sg) => (
                                            <Flex key={sg.storeId} justify="space-between" fontSize="sm">
                                                <Text color="fg.muted" lineClamp={1} maxW="60%">
                                                    {sg.storeName}
                                                </Text>
                                                <Text fontWeight="600">
                                                    {formatCurrency(
                                                        sg.items.reduce(
                                                            (tValue, i) => tValue + lineTotal(i.product, i.quantity),
                                                            0
                                                        )
                                                    )}
                                                </Text>
                                            </Flex>
                                        ))}
                                    </Flex>

                                    <Separator mb={4} />

                                    <Flex justify="space-between" align="center" mb={6}>
                                        <Text fontWeight="700" fontSize="lg">
                                            {t("cart.totalLabel")}
                                        </Text>
                                        <Text fontWeight="800" fontSize="xl" color="brand.primary">
                                            {formatCurrency(totalPrice)}
                                        </Text>
                                    </Flex>

                                    <Badge
                                        colorPalette="blue"
                                        p={3}
                                        borderRadius="lg"
                                        w="100%"
                                        textAlign="center"
                                    >
                                        <Text fontSize="xs" lineHeight="1.4">
                                            {t("cart.helperBadgeText")}
                                        </Text>
                                    </Badge>

                                    <Button
                                        w="100%"
                                        variant="outline"
                                        colorPalette="red"
                                        mt={4}
                                        size="sm"
                                        onClick={clearCart}
                                    >
                                        <Icon as={LuTrash2} />
                                        {t("cart.clearAllBtn")}
                                    </Button>
                                </Box>
                            </Box>
                        </Flex>
                )}

                {/* Mobile Order Summary - Fixed Bottom */}
                {itemCount > 0 && (
                    <Box
                        display={{ base: "block", lg: "none" }}
                        position="fixed"
                        bottom="calc(64px + env(safe-area-inset-bottom))"
                        left={0}
                        right={0}
                        bg="bg.surface"
                        borderTop="1px solid"
                         borderColor="border.default"
                        px={4}
                        py={3}
                        zIndex="sticky"
                        boxShadow="0 -4px 12px rgba(0,0,0,0.08)"
                    >
                        <Flex justify="space-between" align="center">
                            <Box>
                                <Text fontSize="xs" color="fg.muted">
                                    {itemCount === 1
                                        ? t("cart.totalLabelMobileSingle")
                                        : t("cart.totalLabelMobile", { count: itemCount })}
                                </Text>
                                <Text fontWeight="800" fontSize="lg" color="brand.primary">
                                    {formatCurrency(totalPrice)}
                                </Text>
                            </Box>
                            <Button
                                variant="outline"
                                colorPalette="red"
                                size="sm"
                                onClick={clearCart}
                            >
                                <Icon as={LuTrash2} />
                                {t("cart.clearBtn")}
                            </Button>
                        </Flex>
                    </Box>
                )}
            </Container>
        </Box>
    );
}
