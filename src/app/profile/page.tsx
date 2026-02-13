"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuUser,
    LuStore,
    LuBookOpen,
    LuSettings,
    LuLogOut,
    LuChevronRight,
    LuMapPin,
    LuStar,
    LuPencil,
} from "react-icons/lu";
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
            bg="bg.surface"
            cursor="pointer"
            transition="all 0.15s"
            _hover={{ bg: "bg.panel" }}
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
                <Text fontWeight="600" fontSize="sm" color="fg.default">
                    {label}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                    {desc}
                </Text>
            </Box>
            <Icon as={LuChevronRight} boxSize="20px" color="fg.muted" aria-hidden="true" />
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
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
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
                        <Icon as={LuPencil} boxSize="20px" aria-hidden="true" />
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
                            <Icon as={LuUser} boxSize="32px" opacity={0.8} aria-hidden="true" />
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
                                <Icon as={LuMapPin} boxSize="14px" opacity={0.7} aria-hidden="true" />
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
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="16px"
                    role="region"
                    aria-label="Estatísticas do perfil"
                >
                    <Flex justify="space-around">
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuStore} boxSize="24px" color="brand.primary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">0</Text>
                            <Text fontSize="xs" color="fg.muted">Compras</Text>
                        </Flex>
                        <Box w="1px" bg="border.default" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuBookOpen} boxSize="24px" color="brand.secondary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">0</Text>
                            <Text fontSize="xs" color="fg.muted">Cursos</Text>
                        </Flex>
                        <Box w="1px" bg="border.default" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuStar} boxSize="24px" color="#F59E0B" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">0</Text>
                            <Text fontSize="xs" color="fg.muted">Badges</Text>
                        </Flex>
                    </Flex>
                </MotionBox>
            </Box>

            {/* Menu Items */}
            <Box px={{ base: "16px", md: "40px" }} mt="20px" pb="32px">
                <MotionBox {...fadeInUp} transition={{ delay: 0.2 }}>
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        Conta
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuUser}
                                label="Dados pessoais"
                                desc="Editar nome, email e foto"
                                color="#3B82F6"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuMapPin}
                                label="Região e Núcleo"
                                desc={regionDesc}
                                color="#14B8A6"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuSettings}
                                label="Configurações"
                                desc="Notificações e preferências"
                                color="#6B7280"
                            />
                        </Box>
                    </Flex>
                </MotionBox>

                <MotionBox {...fadeInUp} transition={{ delay: 0.3 }} mt="20px">
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        Ações
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuLogOut}
                                label="Sair"
                                desc="Encerrar sessão"
                                color="#EF4444"
                                onClick={handleSignOut}
                            />
                        </Box>
                    </Flex>
                </MotionBox>
            </Box>
        </Box>
    );
}
