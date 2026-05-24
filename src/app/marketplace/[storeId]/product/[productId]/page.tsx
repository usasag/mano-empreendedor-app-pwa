"use client";

import {
    Box,
    Container,
    Text,
    Flex,
    Spinner,
    Image,
    Button,
    Badge,
    Icon,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getProduct, getStore, incrementProductView } from "@/features/marketplace/services";
import { Product, Store } from "@/types/store";
import { MdArrowBack, MdLocationOn, MdStorefront, MdShoppingCart } from "react-icons/md";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { useCartStore } from "@/features/cart/store";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { useAuthStore } from "@/features/auth/store";
import { usePurchasesStore } from "@/features/purchases/store";
import { ReviewsSection } from "@/features/reviews/components";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatCurrencyBRL } from "@/lib/i18n/format";

const log = createLogger("product-detail");

export default function ProductDetailsPage() {
    const params = useParams();
    const storeId = params?.storeId as string;
    const productId = params?.productId as string;
    const [product, setProduct] = useState<Product | null>(null);
    const [store, setStore] = useState<Store | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(0);
    const viewTrackedRef = useRef(false);
    const { addItem } = useCartStore();
    const { user, profile } = useAuthStore();
    const isOwnStore = Boolean(user?.uid && store && store.ownerId === user.uid);
    const { locale, t } = useLanguage();

    useEffect(() => {
        const loadData = async () => {
            if (!storeId || !productId) return;
            try {
                const productData = await getProduct(storeId, productId);
                setProduct(productData);
                // Fetch store to get WhatsApp phone
                if (productData) {
                    const storeData = await getStore(storeId);
                    setStore(storeData);

                    // Increment view count asynchronously
                    if (!viewTrackedRef.current) {
                        incrementProductView(storeId, productId, {
                            userId: user?.uid,
                            userEmail: profile?.email,
                            userRole: profile?.role,
                            region: profile?.region,
                        }).catch((err) => {
                            log.error("Failed to increment view count:", err);
                        });
                        viewTrackedRef.current = true;
                    }
                }
            } catch (error) {
                log.error("Failed to load product:", error);
            } finally {
                setLoading(false);
            }
        };
        if (storeId && productId) {
            loadData();
        }
    }, [storeId, productId, user?.uid, profile?.email, profile?.role, profile?.region]);

    const handleAddToCart = () => {
        if (!product) return;
        if (isOwnStore) {
            toaster.error({ title: t("marketplace.ownStoreAddToCartError") });
            return;
        }
        addItem(product);
        toaster.success({ title: t("marketplace.addedToCartSuccess") });
    };

    const { setPendingProduct, resetPrompt } = usePurchasesStore();
    
    const handleWhatsApp = () => {
        if (!product) return;
        if (isOwnStore) {
            toaster.error({ title: t("marketplace.ownStoreAddToCartError") });
            return;
        }
        
        // Set pending product for tracking
        if (store) {
            setPendingProduct(
                product.id,
                store.id,
                store.name,
                store.ownerId
            );
            // Reset prompt state for new product
            resetPrompt();
        }
        
        const phone = store?.whatsappPhone || "";
        const cleanPhone = phone.replace(/\D/g, "");
        const message = encodeURIComponent(
            `Olá! Tenho interesse no produto: *${product.title}*\n` +
            `Preço: R$ ${product.price.toFixed(2).replace(".", ",")}\n\n` +
            t("marketplace.seenInMarketplace")
        );
        window.open(`https://wa.me/${cleanPhone}?text=${message}`, "_blank");
    };

    if (loading) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!product) {
        return (
            <Container py={8}>
                <Text>{t("marketplace.productNotFound")}</Text>
                <Link href="/marketplace">
                    <Button mt={4}>{t("marketplace.backToMarketplace")}</Button>
                </Link>
            </Container>
        );
    }

    const hasMultipleImages = product.images && product.images.length > 1;

    return (
        <Box pb="100px" bg="bg.canvas" minH="100vh">
            {/* Product Image */}
            <Box h={{ base: "300px", md: "400px" }} bg="bg.panel" position="relative">
                {product.images?.[selectedImage] ? (
                    <Image
                        src={product.images[selectedImage]}
                        alt={product.title}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" color="fg.muted">
                        Sem Foto
                    </Flex>
                )}

                <Link href={`/marketplace/${storeId}`}>
                    <Box
                        position="absolute"
                        top={4}
                        left={4}
                        bg="bg.surface"
                        p={3}
                        borderRadius="full"
                        boxShadow="md"
                        cursor="pointer"
                    >
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
            </Box>

            {/* Image thumbnails */}
            {hasMultipleImages && (
                <Flex px={4} py={2} gap={2} overflowX="auto">
                    {product.images!.map((img, i) => (
                        <Box
                            key={i}
                            w="60px"
                            h="60px"
                            borderRadius="md"
                            overflow="hidden"
                            border="2px solid"
                            borderColor={selectedImage === i ? "brand.primary" : "transparent"}
                            cursor="pointer"
                            flexShrink={0}
                            onClick={() => setSelectedImage(i)}
                        >
                            <Image src={img} alt="" w="100%" h="100%" objectFit="cover" />
                        </Box>
                    ))}
                </Flex>
            )}

            <Container maxW="container.md" mt={hasMultipleImages ? "0" : "-30px"} position="relative" zIndex={1}>
                <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="lg">
                    {/* Store Link */}
                    <Link href={`/marketplace/${storeId}`}>
                        <Flex align="center" gap={2} mb={3} cursor="pointer">
                            <Icon as={MdStorefront} color="brand.primary" />
                            <Text fontSize="sm" fontWeight="600" color="brand.primary">
                                {product.storeName}
                            </Text>
                        </Flex>
                    </Link>

                    <Text fontSize="2xl" fontWeight="bold" color="fg.default" lineHeight="tight" mb={2}>
                        {product.title}
                    </Text>

                    <Flex align="center" justify="space-between" mb={4}>
                        <Text fontSize="3xl" fontWeight="800" color="brand.primary">
                            {formatCurrencyBRL(product.price, locale)}
                        </Text>
                        <Badge colorPalette="green" fontSize="sm" px={3} py={1} borderRadius="full">
                            {t("marketplace.availableBadge")}
                        </Badge>
                    </Flex>

                    <Flex align="center" gap={2} mb={6} color="fg.muted">
                        <Icon as={MdLocationOn} />
                        <Text fontSize="sm">{product.region}</Text>
                    </Flex>

                    <Text fontSize="lg" fontWeight="600" mb={2}>
                        {t("marketplace.descriptionLabel")}
                    </Text>
                    <Text color="fg.muted" lineHeight="tall" mb={8} whiteSpace="pre-wrap">
                        {product.description}
                    </Text>

                    {/* Action buttons */}
                    <Flex direction="column" gap={3}>
                        <Button
                            w="100%"
                            size="lg"
                            bg="brand.primary"
                            color="white"
                            _hover={{ bg: "brand.primary.dark" }}
                            onClick={handleAddToCart}
                            disabled={isOwnStore}
                        >
                            <Icon as={MdShoppingCart} mr={2} />
                            {t("marketplace.addToCartBtn")}
                        </Button>

                        <Button
                            w="100%"
                            size="lg"
                            colorPalette="green"
                            onClick={handleWhatsApp}
                            disabled={isOwnStore}
                        >
                            <Icon as={FaWhatsapp} mr={2} />
                            {t("marketplace.whatsappContactBtn")}
                        </Button>
                    </Flex>

                    {isOwnStore && (
                        <Text fontSize="sm" color="fg.muted" mt={3}>
                            {t("marketplace.ownStoreWarning")}
                        </Text>
                    )}
                </Box>

                {/* Reviews Section */}
                <Box mt="20px">
                    <ReviewsSection
                        targetId={product.id}
                        targetType="product"
                        currentUserId={user?.uid}
                        currentUser={profile ? {
                            uid: profile.uid,
                            displayName: profile.displayName,
                            email: profile.email,
                            phone: profile.phone,
                            photoURL: profile.photoURL,
                        } : undefined}
                        parentDocId={storeId}
                    />
                </Box>
            </Container>
        </Box>
    );
}
