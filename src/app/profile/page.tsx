"use client";

import { Box, Flex, Text, Icon, Input, Button, Spinner } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuUser,
    LuStore,
    LuBookOpen,
    LuLogOut,
    LuChevronRight,
    LuMapPin,
    LuPencil,
    LuCheck,
    LuX,
    LuShieldCheck,
    LuShoppingCart,
    LuShoppingBag,
    LuCircleHelp,
    LuFileText,
    LuLifeBuoy,
    LuBell,
    LuHistory,
    LuSparkles,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { updateProfile } from "firebase/auth";
import { REGIONS, getNucleosByRegion, INTEREST_OPTIONS } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import type { UDVRegion, UserInterest } from "@/types";
import { getUserEnrollments } from "@/features/learn/services";
import { PurchaseHistory } from "@/features/purchases/components/PurchaseHistory";
import Link from "next/link";
import { createLogger } from "@/lib/logger";
import Image from "next/image";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogHeader,
    DialogRoot,
    DialogTitle,
} from "@/components/ui/dialog";
import { OnboardingTour, getTourState } from "@/components/onboarding/OnboardingTour";
import {
    BUYER_TOUR_ID,
    INSTRUCTOR_TOUR_ID,
    VENDOR_TOUR_ID,
    buyerTourSteps,
    instructorTourSteps,
    vendorTourSteps,
} from "@/components/onboarding/tour-definitions";

const log = createLogger("profile");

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
    href?: string;
}

interface ManualTourOption {
    id: string;
    interest: UserInterest;
    label: string;
    description: string;
    stepsCount: number;
    steps: typeof vendorTourSteps;
}

function MenuItem({ icon, label, desc, color, onClick, href }: MenuItemProps) {
    const content = (
        <Flex
            as={href ? "div" : "button"}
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

    if (href) {
        return <Link href={href}>{content}</Link>;
    }

    return content;
}

export default function ProfilePage() {
    const { user, profile, signOut } = useAuthStore();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [historyExpanded, setHistoryExpanded] = useState(false);
    const [tutorialsOpen, setTutorialsOpen] = useState(false);
    const [manualTour, setManualTour] = useState<ManualTourOption | null>(null);

    // Edit form state
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editRegion, setEditRegion] = useState<UDVRegion>("1ª Região");
    const [editNucleo, setEditNucleo] = useState("");
    const [editInterests, setEditInterests] = useState<UserInterest[]>([]);

    // Real stats
    const [enrollmentCount, setEnrollmentCount] = useState(0);
    
    // Check if user has any transaction history (is buyer or seller)
    const showHistory = mounted && profile && (
        profile.role === "vendedor" || 
        profile.role === "instrutor" || 
        profile.role === "administrador" ||
        profile.interests?.includes("vendedor") ||
        profile.interests?.includes("instrutor") ||
        profile.interests?.includes("comprador")
    );

    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    // Fetch real enrollment count
    useEffect(() => {
        if (!user) return;
        getUserEnrollments(user.uid)
            .then((enrollments) => setEnrollmentCount(enrollments.length))
            .catch((err) => log.error("Failed to fetch enrollments:", err));
    }, [user]);

    useEffect(() => {
        if (profile) {
            setEditName(profile.displayName || "");
            setEditPhone(profile.phone || "");
            setEditRegion(profile.region as UDVRegion || "1ª Região");
            setEditNucleo(profile.nucleo_local || "");
            setEditInterests(profile.interests || []);
        }
    }, [profile]);

    const handleSignOut = async () => {
        await signOut();
        router.push("/login");
    };

    const handleStartEdit = () => {
        if (profile) {
            setEditName(profile.displayName || "");
            setEditPhone(profile.phone || "");
            setEditRegion(profile.region as UDVRegion || "1ª Região");
            setEditNucleo(profile.nucleo_local || "");
            setEditInterests(profile.interests || []);
        }
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
    };

    const toggleInterest = (interest: UserInterest) => {
        setEditInterests((prev) =>
            prev.includes(interest)
                ? prev.filter((i) => i !== interest)
                : [...prev, interest]
        );
    };

    const handleSaveProfile = async () => {
        if (!user) return;
        setSaving(true);
        try {
            await updateProfile(user, { displayName: editName });

            const docRef = doc(db, "users", user.uid);
            
            // Check if adding instructor interest (capability is additive via interests)
            const hadInstructorBefore = profile?.interests?.includes("instrutor");
            const hasInstructorNow = editInterests.includes("instrutor");
            const shouldBecomeInstructor = !hadInstructorBefore && hasInstructorNow;
            
            const updateData: Record<string, unknown> = {
                displayName: editName,
                phone: editPhone,
                region: editRegion,
                nucleo_local: editNucleo,
                interests: editInterests,
                updatedAt: serverTimestamp(),
            };
            
            await updateDoc(docRef, updateData);

            useAuthStore.setState((state) => ({
                profile: state.profile
                    ? {
                          ...state.profile,
                          displayName: editName,
                          phone: editPhone,
                          region: editRegion,
                          nucleo_local: editNucleo,
                          interests: editInterests,
                      }
                    : null,
            }));

            setIsEditing(false);

            // If user just added "vendedor" interest and didn't have it before
            const hadSellerBefore = profile?.interests?.includes("vendedor");
            const hasSellerNow = editInterests.includes("vendedor");

            // If user just added "instrutor" interest - redirect to my-courses
            if (shouldBecomeInstructor) {
                toaster.success({
                    title: "Perfil atualizado!",
                    description: "Agora você pode criar e gerenciar seus cursos em Meus Cursos.",
                });
                router.push("/my-courses");
            } else if (!hadSellerBefore && hasSellerNow) {
                // If user just added "vendedor" interest - redirect to my-store
                toaster.success({
                    title: "Perfil atualizado!",
                    description: "Agora você pode solicitar a abertura da sua loja em Minhas Lojas.",
                });
                router.push("/my-store");
            } else {
                toaster.success({ title: "Perfil atualizado com sucesso!" });
            }
        } catch (err) {
            log.error("Failed to update profile:", err);
            toaster.error({ title: "Erro ao atualizar perfil." });
        } finally {
            setSaving(false);
        }
    };

    const displayName = mounted
        ? profile?.displayName || user?.displayName || "Usuário"
        : "Usuário";
    const displayEmail = mounted ? user?.email || "email@exemplo.com" : "email@exemplo.com";
    const photoURL = mounted ? user?.photoURL : null;
    const regionText = mounted ? profile?.region : null;
    const nucleoText = mounted ? profile?.nucleo_local : null;
    const regionDesc = mounted ? profile?.region + " - " + nucleoText || "Configurar localizacao" : "Configurar localizacao";
    const roleText = mounted ? profile?.role : null;

    const tutorialOptions: ManualTourOption[] = (() => {
        if (!profile) return [];

        const options: ManualTourOption[] = [];
        const isSeller =
            profile.role === "vendedor"
            || profile.role === "administrador"
            || profile.interests?.includes("vendedor");
        const isInstructor =
            profile.role === "instrutor"
            || profile.role === "administrador"
            || profile.interests?.includes("instrutor");
        const isBuyer = profile.interests?.includes("comprador");

        if (isSeller) {
            options.push({
                id: VENDOR_TOUR_ID,
                interest: "vendedor",
                label: "Tour de Vendedor",
                description: "Cadastro e gestão da sua loja",
                stepsCount: vendorTourSteps.length,
                steps: vendorTourSteps,
            });
        }

        if (isBuyer) {
            options.push({
                id: BUYER_TOUR_ID,
                interest: "comprador",
                label: "Tour de Comprador",
                description: "Busca, filtros e carrinho",
                stepsCount: buyerTourSteps.length,
                steps: buyerTourSteps,
            });
        }

        if (isInstructor) {
            options.push({
                id: INSTRUCTOR_TOUR_ID,
                interest: "instrutor",
                label: "Tour de Instrutor",
                description: "Criação e gestão de cursos",
                stepsCount: instructorTourSteps.length,
                steps: instructorTourSteps,
            });
        }

        return options;
    })();

    const openTutorials = () => {
        setTutorialsOpen(true);
    };

    const startManualTour = (option: ManualTourOption) => {
        setTutorialsOpen(false);
        setManualTour(option);
    };

    return (
        <Box as="section" aria-label="Perfil do usuario">
            {manualTour && (
                <OnboardingTour
                    steps={manualTour.steps}
                    tourId={manualTour.id}
                    onComplete={() => setManualTour(null)}
                    onSkip={() => setManualTour(null)}
                />
            )}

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
                    {!isEditing ? (
                        <Box
                            as="button"
                            p="8px"
                            borderRadius="12px"
                            bg="rgba(255,255,255,0.15)"
                            cursor="pointer"
                            _hover={{ bg: "rgba(255,255,255,0.25)" }}
                            aria-label="Editar perfil"
                            onClick={handleStartEdit}
                        >
                            <Icon as={LuPencil} boxSize="20px" aria-hidden="true" />
                        </Box>
                    ) : (
                        <Flex gap={2}>
                            <Box
                                as="button"
                                p="8px"
                                borderRadius="12px"
                                bg="rgba(255,255,255,0.15)"
                                cursor="pointer"
                                _hover={{ bg: "rgba(255,255,255,0.25)" }}
                                aria-label="Cancelar edicao"
                                onClick={handleCancelEdit}
                            >
                                <Icon as={LuX} boxSize="20px" aria-hidden="true" />
                            </Box>
                            <Box
                                as="button"
                                p="8px"
                                borderRadius="12px"
                                bg="rgba(255,255,255,0.3)"
                                cursor="pointer"
                                _hover={{ bg: "rgba(255,255,255,0.4)" }}
                                aria-label="Salvar perfil"
                                onClick={handleSaveProfile}
                            >
                                {saving ? (
                                    <Spinner size="sm" color="white" />
                                ) : (
                                    <Icon as={LuCheck} boxSize="20px" aria-hidden="true" />
                                )}
                            </Box>
                        </Flex>
                    )}
                </Flex>

                <Flex align="center" gap="16px">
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
                            <Image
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
                                    {nucleoText ? ` - ${nucleoText}` : ""}
                                </Text>
                            </Flex>
                        )}
                        {roleText && roleText !== "membro" && (
                            <Flex align="center" gap="4px" mt="2px">
                                <Icon as={LuShieldCheck} boxSize="14px" opacity={0.7} aria-hidden="true" />
                                <Text fontSize="xs" opacity={0.7} textTransform="capitalize">
                                    {roleText}
                                </Text>
                            </Flex>
                        )}
                    </Box>
                </Flex>
            </MotionBox>

            {/* Edit Form (inline) */}
            {isEditing && mounted && (
                <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={2}>
                    <MotionBox
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="20px"
                        boxShadow="card"
                        p="20px"
                    >
                        <Text fontWeight="700" fontSize="md" mb={4}>
                            Editar Perfil
                        </Text>

                        <Flex direction="column" gap={4}>
                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nome
                                </Text>
                                <Input
                                    value={editName}
                                    style={{ padding: "12px" }}
                                    onChange={(e) => setEditName(e.target.value)}
                                    placeholder="Seu nome completo"
                                    size="sm"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Telefone
                                </Text>
                                <Input
                                    value={editPhone}
                                    style={{ padding: "12px" }}
                                    onChange={(e) => setEditPhone(e.target.value)}
                                    placeholder="(00) 00000-0000"
                                    size="sm"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Região
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={editRegion}
                                    onChange={(e) => {
                                        setEditRegion(e.currentTarget.value as UDVRegion);
                                        setEditNucleo("");
                                    }}
                                >
                                    {REGIONS.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Núcleo Local
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={editNucleo}
                                    onChange={(e) => setEditNucleo(e.currentTarget.value)}
                                >
                                    <option value="">Selecione seu núcleo</option>
                                    {getNucleosByRegion(editRegion).map((n) => (
                                        <option key={n} value={n}>
                                            {n}
                                        </option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Como deseja participar?
                                </Text>
                                <Flex gap="8px" flexWrap="wrap" mt={2}>
                                    {INTEREST_OPTIONS.map((opt) => (
                                        <Box
                                            key={opt.value}
                                            as="button"
                                            onClick={(e: React.MouseEvent) => { e.preventDefault(); toggleInterest(opt.value); }}
                                            px="14px"
                                            py="8px"
                                            borderRadius="full"
                                            bg={editInterests.includes(opt.value) ? "brand.secondary" : "bg.panel"}
                                            color={editInterests.includes(opt.value) ? "white" : "fg.muted"}
                                            border="1.5px solid"
                                            borderColor={editInterests.includes(opt.value) ? "brand.secondary" : "border.default"}
                                            fontWeight="600"
                                            fontSize="xs"
                                            cursor="pointer"
                                            transition="all 0.2s"
                                            _hover={{ borderColor: "brand.secondary" }}
                                        >
                                            {opt.label}
                                        </Box>
                                    ))}
                                </Flex>
                            </Box>

                            <Flex gap={3} mt={2}>
                                <Button
                                    flex="1"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCancelEdit}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    flex="1"
                                    bg="brand.primary"
                                    color="white"
                                    _hover={{ bg: "brand.primary.dark" }}
                                    size="sm"
                                    onClick={handleSaveProfile}
                                    loading={saving}
                                    loadingText="Salvando..."
                                >
                                    Salvar
                                </Button>
                            </Flex>
                        </Flex>
                    </MotionBox>
                </Box>
            )}

            {/* Stats Cards */}
            <Box px={{ base: "16px", md: "40px" }} mt={isEditing ? "12px" : "-28px"} position="relative" zIndex={1}>
                <MotionBox
                    {...fadeInUp}
                    transition={{ delay: 0.1 }}
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="16px"
                    role="region"
                    aria-label="Estatisticas do perfil"
                >
                    <Flex justify="space-around">
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuStore} boxSize="24px" color="brand.primary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">-</Text>
                            <Text fontSize="xs" color="fg.muted">Compras</Text>
                        </Flex>
                        <Box w="1px" bg="border.default" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuBookOpen} boxSize="24px" color="brand.secondary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">{enrollmentCount}</Text>
                            <Text fontSize="xs" color="fg.muted">Cursos</Text>
                        </Flex>
                        {mounted && profile && (profile.role === "vendedor" || profile.role === "administrador" || profile.interests?.includes("vendedor")) && (
                            <>
                                <Box w="1px" bg="border.default" aria-hidden="true" />
                                <Flex direction="column" align="center" gap="4px">
                                    <Icon as={LuShoppingBag} boxSize="24px" color="#10B981" aria-hidden="true" />
                                    <Text fontWeight="800" fontSize="lg" color="fg.default">{profile.storesCount || 0}</Text>
                                    <Text fontSize="xs" color="fg.muted">Lojas</Text>
                                </Flex>
                            </>
                        )}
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
                                onClick={handleStartEdit}
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuMapPin}
                                label="Região e Núcleo"
                                desc={regionDesc}
                                color="#14B8A6"
                                onClick={handleStartEdit}
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuShoppingCart}
                                label="Meu Carrinho"
                                desc="Ver itens e enviar pedidos"
                                color="#F59E0B"
                                href="/cart"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuBell}
                                label="Notificações"
                                desc="Preferências de e-mail e push"
                                color="#8B5CF6"
                                href="/profile/notifications"
                            />
                        </Box>
                        {tutorialOptions.length > 0 && (
                            <Box role="listitem">
                                <MenuItem
                                    icon={LuSparkles}
                                    label="Tutoriais"
                                    desc="Rever tours por perfil"
                                    color="#6366F1"
                                    onClick={openTutorials}
                                />
                            </Box>
                        )}
                    </Flex>
                </MotionBox>

                {mounted && (profile?.role === "vendedor" || profile?.role === "administrador" || profile?.interests?.includes("vendedor") || profile?.role === "instrutor" || profile?.interests?.includes("instrutor")) && (
                    <MotionBox {...fadeInUp} transition={{ delay: 0.25 }} mt="20px">
                        <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                            Meus Espaços
                        </Text>
                        <Flex direction="column" gap="6px" role="list">
                            {mounted && (profile?.role === "vendedor" || profile?.role === "administrador" || profile?.interests?.includes("vendedor")) && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuStore}
                                        label="Minhas Lojas"
                                        desc="Gerenciar suas lojas"
                                        color="#10B981"
                                        href="/my-store"
                                    />
                                </Box>
                            )}
                            {mounted && (profile?.role === "instrutor" || profile?.role === "administrador" || profile?.interests?.includes("instrutor")) && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuBookOpen}
                                        label="Meus Cursos"
                                        desc="Gerenciar cursos como instrutor"
                                        color="#8B5CF6"
                                        href="/my-courses"
                                    />
                                </Box>
                            )}
                            {mounted && profile?.role === "administrador" && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuShieldCheck}
                                        label="Painel Admin"
                                        desc="Gerenciar plataforma"
                                        color="#EF4444"
                                        href="/admin"
                                    />
                                </Box>
                            )}
                        </Flex>
                    </MotionBox>
                )}

                {showHistory && (
                    <MotionBox {...fadeInUp} transition={{ delay: 0.28 }} mt="20px">
                        <Flex 
                            align="center" 
                            gap="2" 
                            mb="3"
                            cursor="pointer"
                            onClick={() => setHistoryExpanded(!historyExpanded)}
                            _hover={{ opacity: 0.8 }}
                        >
                            <Icon as={LuHistory} boxSize="16px" color="fg.muted" />
                            <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" flex="1">
                                Histórico de Transações
                            </Text>
                            <Icon 
                                as={historyExpanded ? LuChevronRight : LuChevronRight} 
                                boxSize="16px" 
                                color="fg.muted"
                                transform={historyExpanded ? "rotate(90deg)" : "rotate(0deg)"}
                                transition="transform 0.2s"
                            />
                        </Flex>
                        {historyExpanded && (
                            <Box bg="bg.panel" borderRadius="lg" p="4" border="1px solid" borderColor="border.default">
                                <PurchaseHistory />
                            </Box>
                        )}
                        <Text fontSize="xs" color="fg.muted" mt="3" textAlign="center">
                            Registrar compras e vendas ajuda a mostrar o impacto do Mercado Pró-Familia na comunidade empreendedora!
                        </Text>
                    </MotionBox>
                )}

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

                <MotionBox {...fadeInUp} transition={{ delay: 0.35 }} mt="20px">
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        Suporte
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuLifeBuoy}
                                label="Central de Tickets"
                                desc="Falar com a administração"
                                color="#0EA5E9"
                                href="/tickets"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuCircleHelp}
                                label="Perguntas Frequentes"
                                desc="Tire suas dúvidas"
                                color="#8B5CF6"
                                href="/faq"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuFileText}
                                label="Termos de Uso"
                                desc="Regras da plataforma"
                                color="#3B82F6"
                                href="/termos"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuShieldCheck}
                                label="Política de Privacidade"
                                desc="Como usamos seus dados"
                                color="#14B8A6"
                                href="/privacidade"
                            />
                        </Box>
                    </Flex>
                </MotionBox>
            </Box>

            <DialogRoot open={tutorialsOpen} onOpenChange={(e) => setTutorialsOpen(e.open)} placement="center">
                <DialogContent borderRadius="18px">
                    <DialogHeader px={5} pt={5} pb={2} pr={12}>
                        <DialogTitle>Tutoriais</DialogTitle>
                    </DialogHeader>
                    <DialogCloseTrigger />
                    <DialogBody px={5} pb={5} pt={2}>
                        <Text fontSize="sm" color="fg.muted" mb="4">
                            Escolha um tour para rever. Mostramos apenas tutoriais relevantes ao seu perfil.
                        </Text>

                        <Flex direction="column" gap="3">
                            {tutorialOptions.map((option) => {
                                const state = getTourState(option.id);
                                const statusText = !state
                                    ? "Nao iniciado"
                                    : state.skipped
                                        ? "Pulado"
                                        : "Concluido";

                                return (
                                    <Box
                                        key={option.id}
                                        border="1px solid"
                                        borderColor="border.default"
                                        borderRadius="12px"
                                        p="3"
                                    >
                                        <Flex justify="space-between" align="start" gap="3">
                                            <Box>
                                                <Text fontSize="sm" fontWeight="700" color="fg.default">
                                                    {option.label}
                                                </Text>
                                                <Text fontSize="xs" color="fg.muted">
                                                    {option.description} · {option.stepsCount} passos · {statusText}
                                                </Text>
                                            </Box>
                                            <Button
                                                size="sm"
                                                bg="brand.primary"
                                                color="white"
                                                onClick={() => startManualTour(option)}
                                                px={4}
                                                borderRadius="full"
                                            >
                                                Iniciar
                                            </Button>
                                        </Flex>
                                    </Box>
                                );
                            })}
                        </Flex>
                    </DialogBody>
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
