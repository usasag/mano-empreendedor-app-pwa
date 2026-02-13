"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    MdPerson,
    MdStorefront,
    MdMenuBook,
    MdSettings,
    MdLogout,
    MdChevronRight,
    MdLocationOn,
    MdStar,
    MdEdit,
} from "react-icons/md";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
};

interface MenuItemProps {
    icon: React.ElementType;
    label: string;
    desc: string;
    color: string;
    onClick?: () => void;
}

function MenuItem({ icon, label, desc, color, onClick }: MenuItemProps) {
    return (
        <Flex
            as="button"
            w="100%"
            align="center"
            gap="14px"
            px="16px"
            py="14px"
            borderRadius="16px"
            bg="white"
            cursor="pointer"
            transition="all 0.15s"
            _hover={{ bg: "gray.50" }}
            onClick={onClick}
            textAlign="left"
            aria-label={label}
        >
            <Flex
                w="44px"
                h="44px"
                borderRadius="14px"
                bg={`${color}12`}
                align="center"
                justify="center"
                flexShrink={0}
            >
                <Icon as={icon} boxSize="22px" color={color} aria-hidden="true" />
            </Flex>
            <Box flex="1">
                <Text fontWeight="600" fontSize="sm" color="gray.800">
                    {label}
                </Text>
                <Text fontSize="xs" color="gray.500">
                    {desc}
                </Text>
            </Box>
            <Icon as={MdChevronRight} boxSize="20px" color="gray.300" aria-hidden="true" />
        </Flex>
    );
}

export default function ProfilePage() {
    const { user, profile, signOut } = useAuthStore();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    const handleSignOut = async () => {
        await signOut();
        router.push("/login");
    };

    // Consistent default values for SSR — avoids hydration mismatch
    const displayName = mounted
        ? profile?.displayName || user?.displayName || "Usuário"
        : "Usuário";
    const displayEmail = mounted ? user?.email || "email@exemplo.com" : "email@exemplo.com";
    const photoURL = mounted ? user?.photoURL : null;
    const regionText = mounted ? profile?.region : null;
    const nucleoText = mounted ? profile?.nucleo_local : null;
    const regionDesc = mounted ? profile?.region || "Configurar localização" : "Configurar localização";

    return (
        <Box as="section" aria-label="Perfil do usuário">
            {/* Profile Header */}
            <MotionBox
                {...fadeInUp}
                bg="linear-gradient(135deg, #1976D2 0%, #1565C0 60%, #00ACC1 100%)"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                color="white"
                position="relative"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" justify="space-between" mb="20px">
                    <Text as="h1" fontSize="xl" fontWeight="800">
                        Meu Perfil
                    </Text>
                    <Box
                        as="button"
                        p="8px"
                        borderRadius="12px"
                        bg="rgba(255,255,255,0.15)"
                        cursor="pointer"
                        _hover={{ bg: "rgba(255,255,255,0.25)" }}
                        aria-label="Editar perfil"
                    >
                        <Icon as={MdEdit} boxSize="20px" aria-hidden="true" />
                    </Box>
                </Flex>

                <Flex align="center" gap="16px">
                    {/* Avatar */}
                    <Flex
                        w="64px"
                        h="64px"
                        borderRadius="20px"
                        bg="rgba(255,255,255,0.2)"
                        align="center"
                        justify="center"
                        border="2px solid rgba(255,255,255,0.3)"
                        overflow="hidden"
                    >
                        {photoURL ? (
                            <img
                                src={photoURL}
                                alt={`Foto de ${displayName}`}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    borderRadius: "18px",
                                    objectFit: "cover",
                                }}
                            />
                        ) : (
                            <Icon as={MdPerson} boxSize="32px" opacity={0.8} aria-hidden="true" />
                        )}
                    </Flex>

                    <Box>
                        <Text fontWeight="700" fontSize="lg">
                            {displayName}
                        </Text>
                        <Text fontSize="sm" opacity={0.8}>
                            {displayEmail}
                        </Text>
                        {regionText && (
                            <Flex align="center" gap="4px" mt="4px">
                                <Icon as={MdLocationOn} boxSize="14px" opacity={0.7} aria-hidden="true" />
                                <Text fontSize="xs" opacity={0.7}>
                                    {regionText}
                                    {nucleoText ? ` · ${nucleoText}` : ""}
                                </Text>
                            </Flex>
                        )}
                    </Box>
                </Flex>
            </MotionBox>

            {/* Stats Cards */}
            <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={1}>
                <MotionBox
                    {...fadeInUp}
                    transition={{ delay: 0.1 }}
                    bg="white"
                    borderRadius="20px"
                    boxShadow="0 4px 20px rgba(0,0,0,0.06)"
                    p="16px"
                    role="region"
                    aria-label="Estatísticas do perfil"
                >
                    <Flex justify="space-around">
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={MdStorefront} boxSize="24px" color="brand.primary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="gray.800">0</Text>
                            <Text fontSize="xs" color="gray.500">Compras</Text>
                        </Flex>
                        <Box w="1px" bg="gray.100" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={MdMenuBook} boxSize="24px" color="brand.secondary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="gray.800">0</Text>
                            <Text fontSize="xs" color="gray.500">Cursos</Text>
                        </Flex>
                        <Box w="1px" bg="gray.100" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={MdStar} boxSize="24px" color="#FF9800" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="gray.800">0</Text>
                            <Text fontSize="xs" color="gray.500">Badges</Text>
                        </Flex>
                    </Flex>
                </MotionBox>
            </Box>

            {/* Menu Items */}
            <Box px={{ base: "16px", md: "40px" }} mt="20px" pb="32px">
                <MotionBox {...fadeInUp} transition={{ delay: 0.2 }}>
                    <Text as="h2" fontSize="xs" fontWeight="600" color="gray.400" textTransform="uppercase" mb="10px" ml="4px">
                        Conta
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={MdPerson}
                                label="Dados pessoais"
                                desc="Editar nome, email e foto"
                                color="#1976D2"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={MdLocationOn}
                                label="Região e Núcleo"
                                desc={regionDesc}
                                color="#00ACC1"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={MdSettings}
                                label="Configurações"
                                desc="Notificações e preferências"
                                color="#757575"
                            />
                        </Box>
                    </Flex>
                </MotionBox>

                <MotionBox {...fadeInUp} transition={{ delay: 0.3 }} mt="20px">
                    <Text as="h2" fontSize="xs" fontWeight="600" color="gray.400" textTransform="uppercase" mb="10px" ml="4px">
                        Ações
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={MdLogout}
                                label="Sair"
                                desc="Encerrar sessão"
                                color="#F44336"
                                onClick={handleSignOut}
                            />
                        </Box>
                    </Flex>
                </MotionBox>
            </Box>
        </Box>
    );
}
