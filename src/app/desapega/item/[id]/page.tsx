"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Button, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuMapPin,
    LuTag,
    LuMessageCircle,
    LuUser,
    LuCalendar,
} from "react-icons/lu";
import { FaWhatsapp } from "react-icons/fa";
import { getDesapegaItem, updateDesapegaItemStatus } from "@/features/desapega/services";
import type { DesapegaItem } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { useAuthStore } from "@/features/auth/store";

const MotionBox = motion.create(Box);

export default function DesapegaItemPage() {
    const params = useParams();
    const router = useRouter();
    const { profile } = useAuthStore();
    const [item, setItem] = useState<DesapegaItem | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    useEffect(() => {
        loadItem();
    }, [params.id]);

    const loadItem = async () => {
        try {
            const data = await getDesapegaItem(params.id as string);
            setItem(data);
        } catch {
            toaster.error({ title: "Erro ao carregar anúncio" });
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsSold = async () => {
        if (!item) return;
        try {
            await updateDesapegaItemStatus(item.id, "sold");
            setItem({ ...item, status: "sold" });
            toaster.success({ title: "Item marcado como vendido!" });
        } catch {
            toaster.error({ title: "Erro ao atualizar status" });
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(price);
    };

    const formatDate = (date: Date) => {
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(date);
    };

    const isOwner = profile?.uid === item?.sellerId;

    if (loading) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">Carregando...</Text>
            </Box>
        );
    }

    if (!item) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">Anúncio não encontrado</Text>
            </Box>
        );
    }

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="100px">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="bg.surface"
                px="24px"
                pt="48px"
                pb="20px"
                borderBottom="1px solid"
                borderColor="border.default"
            >
                <Link href="/desapega">
                    <Flex align="center" gap="6px" mb="16px" opacity={0.7}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            Voltar
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default" lineClamp={1}>
                    {item.title}
                </Text>
            </MotionBox>

            {/* Image Gallery */}
            <Box position="relative" h="300px" bg="bg.panel">
                {item.images.length > 0 ? (
                    <>
                        <Image
                            src={item.images[currentImageIndex]}
                            alt={item.title}
                            w="100%"
                            h="100%"
                            objectFit="cover"
                        />
                        {item.images.length > 1 && (
                            <Flex
                                position="absolute"
                                bottom="16px"
                                left="50%"
                                transform="translateX(-50%)"
                                gap="8px"
                            >
                                {item.images.map((_, index) => (
                                    <Box
                                        key={index}
                                        w={index === currentImageIndex ? "24px" : "8px"}
                                        h="8px"
                                        borderRadius="full"
                                        bg={index === currentImageIndex ? "white" : "white/50"}
                                        cursor="pointer"
                                        onClick={() => setCurrentImageIndex(index)}
                                        transition="all 0.2s"
                                    />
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
                    >
                        {item.status === "sold" ? "Vendido" : "Reservado"}
                    </Box>
                )}
            </Box>

            {/* Content */}
            <Box p="24px">
                {/* Price */}
                <Text fontSize="2xl" fontWeight="800" color="brand.secondary" mb="8px">
                    {formatPrice(item.price)}
                </Text>

                {/* Condition & Category */}
                <Flex gap="10px" mb="16px">
                    <Box
                        bg={
                            item.condition === "novo"
                                ? "green.100"
                                : item.condition === "semi-novo"
                                    ? "yellow.100"
                                    : "gray.100"
                        }
                        color={
                            item.condition === "novo"
                                ? "green.700"
                                : item.condition === "semi-novo"
                                    ? "yellow.700"
                                    : "gray.700"
                        }
                        px="12px"
                        py="4px"
                        borderRadius="full"
                        fontSize="sm"
                        fontWeight="600"
                    >
                        {item.condition}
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
                        Publicado em {formatDate(item.createdAt)}
                    </Text>
                </Flex>

                {/* Seller Info */}
                <Box bg="bg.panel" borderRadius="16px" p="16px" mb="24px">
                    <Text fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="12px">
                        Vendedor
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
                        onClick={() => window.open(item.whatsappLink!, "_blank")}
                        _hover={{ opacity: 0.9 }}
                    >
                        <Icon as={FaWhatsapp} mr="8px" boxSize="22px" />
                        Contactar no WhatsApp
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
                            onClick={handleMarkAsSold}
                            _hover={{ bg: "bg.subtle" }}
                        >
                            Marcar como Vendido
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
                            Editar
                        </Button>
                    </Flex>
                )}
            </Box>
        </Box>
    );
}
