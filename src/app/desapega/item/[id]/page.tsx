"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toJsDate } from "@/lib/utils";
import { Box, Flex, Text, Icon, Button, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuMapPin,
    LuTag,
    LuUser,
    LuCalendar,
    LuChevronLeft,
    LuChevronRight,
    LuHeart,
    LuBanknote,
    LuX,
} from "react-icons/lu";
import { FaWhatsapp } from "react-icons/fa";
import { getDesapegaItem, updateDesapegaItemStatus } from "@/features/desapega/services";
import type { DesapegaItem, DesapegaDonationType } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { FitImage } from "@/components/ui/fit-image";
import { discountPercent, formatDesapegaPrice, isPriceNegotiable } from "@/features/desapega/price";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { focusRingStyle } from "@/lib/accessibility";

const MotionBox = motion.create(Box);

export default function DesapegaItemPage() {
    const params = useParams();
    const router = useRouter();
    const { locale, t } = useLanguage();
    const { profile } = useAuthStore();
    const prefersReduced = useReducedMotion();
    const [item, setItem] = useState<DesapegaItem | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [showSoldModal, setShowSoldModal] = useState(false);
    const [soldLoading, setSoldLoading] = useState(false);

    useEffect(() => {
        loadItem();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id]);

    const loadItem = async () => {
        try {
            const data = await getDesapegaItem(params.id as string);
            setItem(data);
        } catch {
            toaster.error({ title: t("desapega.itemLoadError") });
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsSold = async (donationType: DesapegaDonationType) => {
        if (!item) return;
        setSoldLoading(true);
        try {
            // A member of an administrative formação — the Sede Geral — has no
            // núcleo by design, so the donation goes to their região. The value
            // is stored and shown to every viewer, so a missing destination is
            // left out rather than saved as a localized "seu núcleo".
            const donationNucleo =
                donationType === "donate" ? profile?.nucleo_local || profile?.region || undefined : undefined;
            await updateDesapegaItemStatus(item.id, "sold", { donationType, donationNucleo });
            setItem({
                ...item,
                status: "sold",
                donationType,
                donationNucleo,
            });
            setShowSoldModal(false);
            toaster.success({
                title: donationType === "donate"
                    ? t("desapega.donateSuccess", { nucleo: donationNucleo ?? t("desapega.donationDestinationFallback") })
                    : t("desapega.soldSuccess"),
            });
        } catch {
            toaster.error({ title: t("desapega.statusUpdateError") });
        } finally {
            setSoldLoading(false);
        }
    };

    const formatDate = (date: Date | null) => {
        if (!date) return "";
        return new Intl.DateTimeFormat(locale, {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(date);
    };

    const isOwner = profile?.uid === item?.sellerId;
    const discount = item ? discountPercent(item) : null;
    const conditionLabel = {
        novo: t("desapega.conditionLabelNovo"),
        "semi-novo": t("desapega.conditionLabelSemiNovo"),
        usado: t("desapega.conditionLabelUsado"),
    };
    const conditionPalette = { novo: "green", "semi-novo": "yellow", usado: "gray" } as const;

    if (loading) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">{t("desapega.loadingText")}</Text>
            </Box>
        );
    }

    if (!item) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">{t("desapega.itemNotFound")}</Text>
            </Box>
        );
    }

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="100px">
            {/* Header */}
            <MotionBox
                {...(prefersReduced ? {} : { initial: { opacity: 0, y: -20 }, animate: { opacity: 1, y: 0 } })}
                transition={prefersReduced ? { duration: 0 } : undefined}
                bg="bg.surface"
                px="24px"
                pt="48px"
                pb="20px"
                borderBottom="1px solid"
                borderColor="border.default"
            >
                <Link href="/desapega" aria-label={t("desapega.backBtnAriaLabel")}>
                    <Flex align="center" gap="6px" mb="16px" opacity={0.7} {...focusRingStyle}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            {t("desapega.backBtn")}
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default" wordBreak="break-word">
                    {item.title}
                </Text>
            </MotionBox>

            {/* Image Gallery */}
            <Box
                position="relative"
                {...(item.images.length > 0
                    ? { aspectRatio: 1, maxH: { base: "70vh", md: "480px" } }
                    : { h: "300px" })}
                bg="bg.panel"
                overflow="hidden"
            >
                {item.images.length > 0 ? (
                    <>
                        {/* Preload all images - stacked with opacity */}
                        {item.images.map((img, index) => (
                            <FitImage
                                key={index}
                                src={img}
                                alt={`${item.title} - ${index + 1}`}
                                kind="desapegaPhoto"
                                loading="eager"
                                position="absolute"
                                inset="0"
                                w="100%"
                                h="100%"
                                opacity={index === currentImageIndex ? 1 : 0}
                                transition="opacity 0.3s"
                                pointerEvents="none"
                                aria-hidden={index !== currentImageIndex}
                            />
                        ))}

                        {/* Navigation Arrows */}
                        {item.images.length > 1 && (
                            <>
                                <Box
                                    as="button"
                                    aria-label={t("desapega.prevImage")}
                                    position="absolute"
                                    top="50%"
                                    left="12px"
                                    transform="translateY(-50%)"
                                    bg="black/50"
                                    color="white"
                                    w="44px"
                                    h="44px"
                                    borderRadius="full"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    zIndex={10}
                                    onClick={() => setCurrentImageIndex(i => i === 0 ? item.images.length - 1 : i - 1)}
                                    _hover={{ bg: "black/70" }}
                                    transition="all 0.2s"
                                >
                                    <Icon as={LuChevronLeft} boxSize="24px" />
                                </Box>
                                <Box
                                    as="button"
                                    aria-label={t("desapega.nextImage")}
                                    position="absolute"
                                    top="50%"
                                    right="12px"
                                    transform="translateY(-50%)"
                                    bg="black/50"
                                    color="white"
                                    w="44px"
                                    h="44px"
                                    borderRadius="full"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    zIndex={10}
                                    onClick={() => setCurrentImageIndex(i => i === item.images.length - 1 ? 0 : i + 1)}
                                    _hover={{ bg: "black/70" }}
                                    transition="all 0.2s"
                                >
                                    <Icon as={LuChevronRight} boxSize="24px" />
                                </Box>
                            </>
                        )}

                        {/* Image Counter */}
                        {item.images.length > 1 && (
                            <Box
                                position="absolute"
                                top="16px"
                                right="16px"
                                bg="black/50"
                                color="white"
                                px="10px"
                                py="4px"
                                borderRadius="full"
                                fontSize="xs"
                                fontWeight="600"
                                zIndex={10}
                            >
                                {currentImageIndex + 1} / {item.images.length}
                            </Box>
                        )}

                        {/* Dots Indicator */}
                        {item.images.length > 1 && (
                            <Flex
                                position="absolute"
                                bottom="16px"
                                left="50%"
                                transform="translateX(-50%)"
                                gap="8px"
                                zIndex={10}
                            >
                                {item.images.map((_, index) => (
                                    <Box
                                        key={index}
                                        as="button"
                                        aria-label={t("desapega.goToImage", { index: index + 1 })}
                                        aria-current={index === currentImageIndex}
                                        py="10px"
                                        cursor="pointer"
                                        onClick={() => setCurrentImageIndex(index)}
                                    >
                                        <Box
                                            w={index === currentImageIndex ? "24px" : "8px"}
                                            h="8px"
                                            borderRadius="full"
                                            bg={index === currentImageIndex ? "white" : "white/50"}
                                            boxShadow="0 0 2px rgba(0,0,0,0.5)"
                                            transition="all 0.2s"
                                        />
                                    </Box>
                                ))}
                            </Flex>
                        )}
                    </>
                ) : (
                    <Flex align="center" justify="center" h="100%">
                        <Icon as={LuTag} boxSize="64px" color="fg.muted" />
                    </Flex>
                )}

                {/* Status Badge */}
                {item.status !== "available" && (
                    <Box
                        position="absolute"
                        top="16px"
                        left="16px"
                        bg={item.status === "sold" ? "red.500" : "yellow.500"}
                        color="white"
                        px="12px"
                        py="4px"
                        borderRadius="full"
                        fontSize="sm"
                        fontWeight="700"
                        zIndex={10}
                    >
                        {item.status === "sold" ? t("desapega.statusSold") : t("desapega.statusReserved")}
                    </Box>
                )}
            </Box>

            {/* Content */}
            <Box p="24px">
                {/* Price */}
                <Flex align="center" gap="12px" mb="8px">
                    <Text fontSize="2xl" fontWeight="800" color="brand.secondary">
                        {formatDesapegaPrice(item, locale)}
                    </Text>
                    {discount !== null && (
                        <Text fontSize="md" color="fg.muted" textDecoration="line-through">
                            {formatDesapegaPrice({ price: item.originalPrice! }, locale)}
                        </Text>
                    )}
                    {discount !== null && (
                        <Box
                            colorPalette="green" bg="colorPalette.subtle"
                            color="fg.default"
                            px="8px"
                            py="2px"
                            borderRadius="full"
                            fontSize="xs"
                            fontWeight="700"
                        >
                            -{discount}%
                        </Box>
                    )}
                </Flex>

                {/* Donation badge (shown after sale) */}
                {item.status === "sold" && item.donationType && (
                    <Box
                        colorPalette={item.donationType === "donate" ? "pink" : "blue"}
                        bg="colorPalette.subtle"
                        border="1px solid"
                        borderColor="colorPalette.muted"
                        borderRadius="12px"
                        p="12px"
                        mb="16px"
                    >
                        <Text fontSize="sm" fontWeight="600" color="fg.default">
                            {item.donationType === "donate"
                                ? t("desapega.soldDonationText", { nucleo: item.donationNucleo || t("desapega.sellerNucleoFallback") })
                                : t("desapega.soldReceivedText")}
                        </Text>
                    </Box>
                )}

                {/* Condition & Category */}
                <Flex gap="10px" mb="16px" wrap="wrap">
                    <Box
                        colorPalette={conditionPalette[item.condition] ?? "gray"}
                        bg="colorPalette.subtle"
                        color="colorPalette.fg"
                        px="12px"
                        py="4px"
                        borderRadius="full"
                        fontSize="sm"
                        fontWeight="600"
                    >
                        {conditionLabel[item.condition] ?? item.condition}
                    </Box>
                    <Box
                        bg="brand.secondary/10"
                        color="brand.secondary"
                        px="12px"
                        py="4px"
                        borderRadius="full"
                        fontSize="sm"
                        fontWeight="600"
                    >
                        {item.category}
                    </Box>
                </Flex>

                {/* Description */}
                <Text fontSize="sm" color="fg.default" mb="24px" whiteSpace="pre-wrap">
                    {item.description}
                </Text>

                {/* Location */}
                <Flex align="center" gap="8px" mb="16px">
                    <Icon as={LuMapPin} boxSize="18px" color="fg.muted" />
                    <Text fontSize="sm" color="fg.muted">
                        {item.city}/{item.state} - {item.region}
                    </Text>
                </Flex>

                {/* Date */}
                <Flex align="center" gap="8px" mb="24px">
                    <Icon as={LuCalendar} boxSize="18px" color="fg.muted" />
                    <Text fontSize="sm" color="fg.muted">
                        {t("desapega.publishedOn", { date: formatDate(toJsDate(item.createdAt)) })}
                    </Text>
                </Flex>

                {/* Seller Info */}
                <Box bg="bg.panel" borderRadius="16px" p="16px" mb="24px">
                    <Text fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="12px">
                        {t("desapega.sellerLabel")}
                    </Text>
                    <Flex align="center" gap="12px">
                        {item.sellerPhotoURL ? (
                            <Image
                                src={item.sellerPhotoURL}
                                alt={item.sellerName}
                                w="48px"
                                h="48px"
                                borderRadius="full"
                                objectFit="cover"
                            />
                        ) : (
                            <Box
                                w="48px"
                                h="48px"
                                borderRadius="full"
                                bg="brand.secondary/10"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                            >
                                <Icon as={LuUser} boxSize="24px" color="brand.secondary" />
                            </Box>
                        )}
                        <Box>
                            <Text fontWeight="600" color="fg.default">
                                {item.sellerName}
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                                {item.region}
                            </Text>
                        </Box>
                    </Flex>
                </Box>

                {/* Actions */}
                {!isOwner && item.status === "available" && item.whatsappLink && (
                    <Button
                        w="100%"
                        bg="#25D366"
                        color="white"
                        py="16px"
                        borderRadius="14px"
                        fontWeight="700"
                        fontSize="md"
                        gap="8px"
                        onClick={() => window.open(item.whatsappLink!, "_blank")}
                        _hover={{ opacity: 0.9 }}
                    >
                        <Icon as={FaWhatsapp} boxSize="22px" />
                        {t("desapega.whatsappContactBtn")}
                    </Button>
                )}

                {isOwner && item.status === "available" && (
                    <Flex gap="12px">
                        <Button
                            flex="1"
                            bg="bg.panel"
                            color="fg.default"
                            py="16px"
                            borderRadius="14px"
                            fontWeight="600"
                            onClick={() => setShowSoldModal(true)}
                            _hover={{ bg: "bg.subtle" }}
                        >
                            {t("desapega.markAsSoldBtn")}
                        </Button>
                        <Button
                            flex="1"
                            bg="brand.secondary"
                            color="white"
                            py="16px"
                            borderRadius="14px"
                            fontWeight="700"
                            onClick={() => router.push(`/desapega/edit/${item.id}`)}
                            _hover={{ opacity: 0.9 }}
                        >
                            {t("desapega.editBtn")}
                        </Button>
                    </Flex>
                )}
            </Box>

            {/* Sold Modal - Donate or Receive */}
            {showSoldModal && (
                <Box
                    position="fixed"
                    top="0"
                    left="0"
                    w="100vw"
                    h="100dvh"
                    bg="black/60"
                    zIndex={1000}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    p="24px"
                    onClick={() => setShowSoldModal(false)}
                >
                    <MotionBox
                        {...(prefersReduced ? {} : { initial: { opacity: 0, scale: 0.9, y: 20 }, animate: { opacity: 1, scale: 1, y: 0 } })}
                        transition={prefersReduced ? { duration: 0 } : undefined}
                        bg="bg.surface"
                        borderRadius="24px"
                        p="28px"
                        maxW="400px"
                        w="100%"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        boxShadow="xl"
                    >
                        <Flex justify="space-between" align="center" mb="20px">
                            <Text fontSize="lg" fontWeight="800" color="fg.default">
                                {t("desapega.soldModalTitle")}
                            </Text>
                            <Box
                                as="button"
                                aria-label={t("desapega.closeBtn")}
                                cursor="pointer"
                                onClick={() => setShowSoldModal(false)}
                                w="44px"
                                h="44px"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                borderRadius="full"
                                _hover={{ bg: "bg.panel" }}
                            >
                                <Icon as={LuX} boxSize="20px" color="fg.muted" />
                            </Box>
                        </Flex>

                        <Text fontSize="sm" color="fg.muted" mb="24px" lineHeight="1.5">
                            {isPriceNegotiable(item)
                                ? t("desapega.soldModalDescNegotiable")
                                : t("desapega.soldModalDesc", { price: formatDesapegaPrice(item, locale) })}
                        </Text>

                        <Flex direction="column" gap="14px">
                            {/* Receive option */}
                            <Box
                                as="button"
                                colorPalette="blue" bg="colorPalette.subtle"
                                border="2px solid"
                                borderColor="colorPalette.muted"
                                borderRadius="16px"
                                p="20px"
                                cursor="pointer"
                                transition="all 0.2s"
                                _hover={{ borderColor: "blue.400", transform: "translateY(-2px)", boxShadow: "md" }}
                                onClick={() => handleMarkAsSold("receive")}
                                opacity={soldLoading ? 0.5 : 1}
                                pointerEvents={soldLoading ? "none" : "auto"}
                            >
                                <Flex align="center" gap="14px">
                                    <Flex
                                        w="48px"
                                        h="48px"
                                        borderRadius="14px"
                                        colorPalette="blue" bg="colorPalette.subtle"
                                        align="center"
                                        justify="center"
                                        flexShrink={0}
                                    >
                                        <Icon as={LuBanknote} boxSize="24px" color="blue.600" />
                                    </Flex>
                                    <Box textAlign="left">
                                        <Text fontWeight="700" fontSize="md" color="colorPalette.fg">
                                            {t("desapega.receiveOptionTitle")}
                                        </Text>
                                        <Text fontSize="xs" color="blue.600" lineHeight="1.4">
                                            {t("desapega.receiveOptionDesc")}
                                        </Text>
                                    </Box>
                                </Flex>
                            </Box>

                            {/* Donate option */}
                            <Box
                                as="button"
                                colorPalette="pink" bg="colorPalette.subtle"
                                border="2px solid"
                                borderColor="colorPalette.muted"
                                borderRadius="16px"
                                p="20px"
                                cursor="pointer"
                                transition="all 0.2s"
                                _hover={{ borderColor: "pink.400", transform: "translateY(-2px)", boxShadow: "md" }}
                                onClick={() => handleMarkAsSold("donate")}
                                opacity={soldLoading ? 0.5 : 1}
                                pointerEvents={soldLoading ? "none" : "auto"}
                            >
                                <Flex align="center" gap="14px">
                                    <Flex
                                        w="48px"
                                        h="48px"
                                        borderRadius="14px"
                                        colorPalette="pink" bg="colorPalette.subtle"
                                        align="center"
                                        justify="center"
                                        flexShrink={0}
                                    >
                                        <Icon as={LuHeart} boxSize="24px" color="pink.600" />
                                    </Flex>
                                    <Box textAlign="left">
                                        <Text fontWeight="700" fontSize="md" color="colorPalette.fg">
                                            {t("desapega.donateOptionTitle")}
                                        </Text>
                                        <Text fontSize="xs" color="pink.600" lineHeight="1.4">
                                            {profile?.nucleo_local || profile?.region
                                                ? t("desapega.donateOptionDescWithNucleo", {
                                                      nucleo: profile.nucleo_local || profile.region,
                                                  })
                                                : t("desapega.donateOptionDesc")}
                                        </Text>
                                    </Box>
                                </Flex>
                            </Box>
                        </Flex>

                        {soldLoading && (
                            <Text fontSize="sm" color="fg.muted" textAlign="center" mt="16px">
                                {t("desapega.processingText")}
                            </Text>
                        )}
                    </MotionBox>
                </Box>
            )}
        </Box>
    );
}
