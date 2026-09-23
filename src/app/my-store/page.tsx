"use client";

import { Suspense, useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { useMarketplaceStore } from "@/features/marketplace/store";
import {
    Box,
    Flex,
    Text,
    Button,
    Spinner,
    SimpleGrid,
    Icon,
    Container,
    Badge,
    Textarea,
    Input,
} from "@chakra-ui/react";
import { useRouter, useSearchParams } from "next/navigation";
import { StoreForm } from "@/features/marketplace/components/StoreForm";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { ImageUpload } from "@/features/marketplace/components/ImageUpload";
import {
    LuPlus,
    LuPencil,
    LuStore,
    LuPackage,
    LuEye,
    LuCircleAlert,
    LuCircleCheck,
    LuClock,
    LuSend,
    LuArrowLeft,
    LuChartNoAxesCombined,
} from "react-icons/lu";
import { FaWhatsapp } from "react-icons/fa";
import Link from "next/link";
import { registerStore, submitStoreForReview, updateStore } from "@/features/marketplace/services";
import { CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import type { Store, StoreStatus } from "@/types/store";
import { createLogger } from "@/lib/logger";
import type { IconType } from "react-icons/lib";

const log = createLogger("my-store");

const STATUS_MAP: Record<StoreStatus, { label: string; colorPalette: string; icon: IconType }> = {
    pending_registration: { label: "Aguardando Aprovação", colorPalette: "blue", icon: LuClock },
    draft: { label: "Rascunho", colorPalette: "gray", icon: LuPencil },
    pending_review: { label: "Em Revisão", colorPalette: "yellow", icon: LuClock },
    approved: { label: "Aprovada", colorPalette: "green", icon: LuCircleCheck },
    revision: { label: "Revisão Solicitada", colorPalette: "orange", icon: LuCircleAlert },
    rejected: { label: "Rejeitada", colorPalette: "red", icon: LuCircleAlert },
};

// ─── Back to the store list ──────────────────────────────────
/**
 * The only route from a store back to "Minhas Lojas" — and therefore the only
 * route to opening a second store. It is shown even when the seller owns a
 * single store, because otherwise there is nowhere to ask for another one.
 */
function BackToStoresButton({ onBack, onBrand }: { onBack: () => void; onBrand?: boolean }) {
    return (
        <Button
            variant="ghost"
            size="sm"
            minH="44px"
            px={3}
            gap="8px"
            mb={onBrand ? 3 : 4}
            color={onBrand ? "white" : undefined}
            _hover={onBrand ? { bg: "whiteAlpha.200" } : undefined}
            onClick={onBack}
        >
            <Icon as={LuArrowLeft} />
            Minhas Lojas
        </Button>
    );
}

// ─── Store Listing Card ───────────────────────────────────────────────
function StoreListingCard({
    store,
    onSelect,
}: {
    store: Store;
    onSelect: (id: string) => void;
}) {
    const status = STATUS_MAP[store.status];
    return (
        <Box
            bg="bg.surface"
            borderRadius="xl"
            boxShadow="sm"
            p={5}
            cursor="pointer"
            transition="all 0.15s"
            _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
            onClick={() => onSelect(store.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") onSelect(store.id);
            }}
        >
            <Flex justify="space-between" align="start" mb={3}>
                <Text fontWeight="700" fontSize="md" color="fg.default" lineClamp={1}>
                    {store.name}
                </Text>
                <Badge
                    colorPalette={status.colorPalette}
                    fontSize="2xs"
                    px={2}
                    py={0.5}
                    borderRadius="full"
                    flexShrink={0}
                    ml={2}
                >
                    <Icon as={status.icon} />
                    {status.label}
                </Badge>
            </Flex>
            <Text fontSize="sm" color="fg.muted" lineClamp={2} mb={3}>
                {store.goal || store.description || "Sem descrição"}
            </Text>
            <Flex gap={2} flexWrap="wrap">
                {store.categories?.slice(0, 3).map((cat) => (
                    <Badge key={cat} variant="subtle" fontSize="2xs" borderRadius="full">
                        {cat}
                    </Badge>
                ))}
                {(store.categories?.length || 0) > 3 && (
                    <Badge variant="subtle" fontSize="2xs" borderRadius="full">
                        +{(store.categories?.length || 0) - 3}
                    </Badge>
                )}
            </Flex>
            <Text fontSize="xs" color="fg.muted" mt={3}>
                {store.region || "Sem região"}
            </Text>
        </Box>
    );
}

// ─── Registration Form (extracted) ────────────────────────────────────
function RegistrationForm({
    isAdditional,
    onRegistered,
}: {
    isAdditional: boolean;
    onRegistered: (storeId: string) => void;
}) {
    const { user, profile } = useAuthStore();
    const { fetchUserStores, selectStore } = useMarketplaceStore();
    const [regName, setRegName] = useState("");
    const [regGoal, setRegGoal] = useState("");
    const [regCategories, setRegCategories] = useState<string[]>([]);
    const [submittingReg, setSubmittingReg] = useState(false);

    const toggleCategory = (cat: string) => {
        setRegCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        );
    };

    const handleRegister = async () => {
        if (!user || !profile) return;
        if (!regName.trim()) {
            toaster.error({ title: "Informe o nome da loja." });
            return;
        }
        if (!regGoal.trim()) {
            toaster.error({ title: "Descreva o objetivo principal da sua loja." });
            return;
        }
        if (regCategories.length === 0) {
            toaster.error({ title: "Selecione pelo menos uma categoria." });
            return;
        }

        setSubmittingReg(true);
        try {
            const newStoreId = await registerStore(user.uid, {
                name: regName.trim(),
                goal: regGoal.trim(),
                categories: regCategories,
                owner: {
                    uid: user.uid,
                    displayName: profile.displayName || user.displayName || "",
                    email: profile.email || user.email || "",
                    phone: profile.phone || "",
                    photoURL: profile.photoURL || user.photoURL || "",
                },
            });
            toaster.success({ title: "Solicitação enviada com sucesso!" });
            // Land on the new store's own screen, so the seller sees the same
            // "estamos analisando" confirmation whether it is their first store
            // or their fourth — instead of staring at the form they just sent.
            await fetchUserStores(user.uid);
            await selectStore(newStoreId);
            onRegistered(newStoreId);
        } catch (err) {
            log.error("Failed to register store:", err);
            toaster.error({ title: "Erro ao enviar solicitação." });
        } finally {
            setSubmittingReg(false);
        }
    };

    return (
        <Container px={4} maxW="container.md" py={8}>
            <Box textAlign="center" mb={8}>
                <Icon as={LuStore} boxSize="64px" color="fg.muted" mb={4} />
                <Text fontSize="2xl" fontWeight="bold" color="fg.default">
                    {isAdditional ? "Solicitar Nova Loja" : "Solicitar Abertura de Loja"}
                </Text>
                <Text color="fg.muted" maxW="400px" mx="auto">
                    {isAdditional
                        ? "Você pode ter mais de uma loja na Rede Pró-Família — uma para cada negócio. Preencha os dados desta nova loja; um administrador irá analisar a solicitação. Suas lojas atuais continuam funcionando normalmente."
                        : "Preencha o formulário abaixo para solicitar a abertura da sua loja na Rede Pró-Família. Um administrador irá analisar sua solicitação."}
                </Text>
            </Box>
            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <Flex direction="column" gap={5}>
                    <Box bg="bg.panel" border="1px solid" borderColor="border.default" borderRadius="lg" p={3}>
                        <Text fontSize="xs" color="fg.muted" lineHeight="1.6">
                            Dica de imagem: Logotipo ideal em 512x512 px (quadrado) e capa ideal em 1600x900 px (16:9). Use imagens nítidas para melhor resultado.
                        </Text>
                    </Box>
                    <Box data-tour="store-name">
                        <Text fontWeight="600" mb={2}>Nome da Loja *</Text>
                        <Input
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Ex: Artesanatos da Maria"
                            padding={3}
                            borderRadius="lg"
                        />
                    </Box>
                    <Box data-tour="store-goal">
                        <Text fontWeight="600" mb={2}>Qual o objetivo principal da sua loja? *</Text>
                        <Text fontSize="xs" color="fg.muted" mb={2}>
                            Conte-nos sobre o que você pretende vender e como isso pode beneficiar a comunidade.
                        </Text>
                        <Textarea
                            value={regGoal}
                            onChange={(e) => setRegGoal(e.target.value)}
                            placeholder="Descreva o objetivo da sua loja..."
                            padding={3}
                            borderRadius="lg"
                            rows={4}
                        />
                    </Box>
                    <Box data-tour="store-categories">
                        <Text fontWeight="600" mb={2}>Categorias de Produtos e Serviços *</Text>
                        <Text fontSize="xs" color="fg.muted" mb={3}>
                            Selecione as categorias que melhor descrevem o que você pretende vender.
                        </Text>
                        <Flex gap={2} flexWrap="wrap">
                            {CATEGORIES.map((cat) => (
                                <Button
                                    key={cat}
                                    size="sm"
                                    padding={4}
                                    variant={regCategories.includes(cat) ? "solid" : "outline"}
                                    colorPalette={regCategories.includes(cat) ? "blue" : "gray"}
                                    onClick={() => toggleCategory(cat)}
                                    borderRadius="full"
                                >
                                    {cat}
                                </Button>
                            ))}
                        </Flex>
                    </Box>
                    <Button
                        bg="brand.primary"
                        color="white"
                        _hover={{ bg: "brand.primary.dark" }}
                        size="lg"
                        onClick={handleRegister}
                        loading={submittingReg}
                        data-tour="store-submit"
                        loadingText="Enviando..."
                        mt={2}
                    >
                        <Icon as={LuSend} />
                        Enviar Solicitação
                    </Button>
                </Flex>
            </Box>
        </Container>
    );
}

// ─── Store Dashboard (single selected store) ─────────────────────────
function StoreDashboard({
    store,
    onBack,
}: {
    store: Store;
    onBack: () => void;
}) {
    const { user } = useAuthStore();
    const { userProducts, fetchUserStores } = useMarketplaceStore();
    const [activeTab, setActiveTab] = useState<"products" | "branding" | "settings">("products");
    const [submittingForReview, setSubmittingForReview] = useState(false);
    const [brandingLogo, setBrandingLogo] = useState(store.logoImage || "");
    const [brandingCover, setBrandingCover] = useState(store.coverImage || "");
    const [savingBranding, setSavingBranding] = useState(false);

    useEffect(() => {
        setBrandingLogo(store.logoImage || "");
        setBrandingCover(store.coverImage || "");
    }, [store.id, store.logoImage, store.coverImage]);

    const handleSubmitForReview = async () => {
        // Validate required fields before submission
        const missing: string[] = [];
        if (!store.name || store.name.trim().length < 3) missing.push("Nome da loja");
        if (!store.description || store.description.trim().length < 10) missing.push("Descrição");
        if (!store.region) missing.push("Região");
        if (!store.whatsappPhone) missing.push("WhatsApp");
        if (!store.categories || store.categories.length === 0) missing.push("Categoria");

        if (missing.length > 0) {
            toaster.error({
                title: "Preencha os campos obrigatórios",
                description: `Faltam: ${missing.join(", ")}`,
            });
            return;
        }

        setSubmittingForReview(true);
        try {
            await submitStoreForReview(store.id);
            toaster.success({ title: "Loja enviada para revisão!" });
            if (user) fetchUserStores(user.uid);
        } catch (err) {
            log.error("Failed to submit store for review:", err);
            toaster.error({ title: "Erro ao enviar para revisão." });
        } finally {
            setSubmittingForReview(false);
        }
    };

    const storeStatus = STATUS_MAP[store.status];
    const hasWhatsApp = !!store.whatsappPhone;
    const isDraftOrRevision = store.status === "draft" || store.status === "revision";
    // What is still missing before the store can go to review. Derived from the
    // same conditions that gate the button, so the list can never disagree with
    // whether it is enabled.
    const submitBlockers: string[] = [
        !(store.name && store.name.trim().length >= 3) && "Informe o nome da loja (ao menos 3 caracteres)",
        !(store.description && store.description.trim().length >= 10) && "Escreva uma descrição (ao menos 10 caracteres)",
        !store.region && "Selecione a região da loja",
        !store.whatsappPhone && "Cadastre o número de WhatsApp",
        !(store.categories && store.categories.length > 0) && "Escolha ao menos uma categoria",
    ].filter((item): item is string => typeof item === "string");
    const canSubmitForReview = submitBlockers.length === 0;

    const handleSaveBranding = async () => {
        setSavingBranding(true);
        try {
            await updateStore(store.id, {
                logoImage: brandingLogo,
                coverImage: brandingCover,
            });
            toaster.success({ title: "Capa e logotipo atualizados." });
            if (user) await fetchUserStores(user.uid);
        } catch (err) {
            log.error("Failed to update branding:", err);
            toaster.error({ title: "Erro ao atualizar capa e logotipo." });
        } finally {
            setSavingBranding(false);
        }
    };

    // --- PENDING REGISTRATION ---
    if (store.status === "pending_registration") {
        return (
            <Container px={4} maxW="container.md" py={8}>
                <BackToStoresButton onBack={onBack} />
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuClock} boxSize="64px" color="blue.500" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2}>
                        Solicitação Enviada!
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Sua solicitação para abrir a loja &quot;{store.name}&quot; está sendo analisada por um administrador. Você será notificado quando houver uma atualização.
                    </Text>
                    <Box colorPalette="blue" bg="colorPalette.subtle" p={4} borderRadius="lg" maxW="400px" mx="auto">
                        <Text fontSize="sm" fontWeight="600" color="colorPalette.fg" mb={2}>Resumo da Solicitação</Text>
                        <Flex direction="column" gap={1} textAlign="left">
                            <Text fontSize="xs" color="fg.default"><strong>Nome:</strong> {store.name}</Text>
                            <Text fontSize="xs" color="fg.default"><strong>Objetivo:</strong> {store.goal}</Text>
                            <Text fontSize="xs" color="fg.default"><strong>Categorias:</strong> {store.categories?.join(", ")}</Text>
                        </Flex>
                    </Box>
                </Box>
            </Container>
        );
    }

    // --- REJECTED ---
    if (store.status === "rejected") {
        return (
            <Container px={4} maxW="container.md" py={8}>
                <BackToStoresButton onBack={onBack} />
                {/* colorPalette on the card so the heading below adapts to the
                    theme instead of staying a light-mode red. */}
                <Box colorPalette="red" textAlign="center" bg="bg.surface" p={{ base: 6, md: 8 }} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuCircleAlert} boxSize="64px" color="colorPalette.fg" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2} color="colorPalette.fg">
                        Solicitação Rejeitada
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Infelizmente, sua solicitação para a loja &quot;{store.name}&quot; foi rejeitada.
                    </Text>
                    {store.adminComment && (
                        <Box colorPalette="red" bg="colorPalette.subtle" p={4} borderRadius="lg" maxW="400px" mx="auto" mb={4}>
                            <Text fontSize="sm" fontWeight="600" color="colorPalette.fg" mb={1}>Comentário do Administrador:</Text>
                            <Text fontSize="sm" color="fg.default">{store.adminComment}</Text>
                        </Box>
                    )}
                    <Text fontSize="xs" color="fg.muted">
                        Entre em contato com a administração para mais informações.
                    </Text>
                </Box>
            </Container>
        );
    }

    // --- PENDING REVIEW ---
    if (store.status === "pending_review") {
        return (
            <Container px={4} maxW="container.md" py={8}>
                <BackToStoresButton onBack={onBack} />
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuClock} boxSize="64px" color="yellow.500" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2}>
                        Loja Enviada para Revisão
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Sua loja &quot;{store.name}&quot; foi enviada para revisão final de um administrador. Você será notificado quando houver uma atualização.
                    </Text>
                    <Badge colorPalette="yellow" fontSize="16px" px={4} py={3} borderRadius="full" gap="8px">
                        <Icon as={LuClock} />
                        Aguardando Revisão Final
                    </Badge>
                </Box>
            </Container>
        );
    }

    // --- DRAFT / REVISION / APPROVED — Full Dashboard ---
    return (
        <Box pb="100px">
            {/* Header */}
            <Box bg="brand.primary" color="white" pt={8} pb={16} px={4}>
                <Container maxW="container.lg">
                    <BackToStoresButton onBack={onBack} onBrand />
                    <Flex justify="space-between" align="center" gap={3} mb={4}>
                        <Flex align="center" gap={3} minW={0} flex="1">
                            <Text fontSize="2xl" fontWeight="bold" lineClamp={1}>
                                {store.name}
                            </Text>
                            <Badge
                                colorPalette={storeStatus.colorPalette}
                                fontSize="xs"
                                px={2}
                                py={0.5}
                                borderRadius="full"
                            >
                                <Icon as={storeStatus.icon} />
                                {storeStatus.label}
                            </Badge>
                        </Flex>
                        {store.status === "approved" && (
                            <Link href={`/marketplace/${store.id}`}>
                                <Button
                                    variant="outline"
                                    colorPalette="whiteAlpha"
                                    size="sm"
                                    minH="44px"
                                    px={4}
                                    flexShrink={0}
                                >
                                    <Icon as={LuEye} />
                                    Ver Loja Pública
                                </Button>
                            </Link>
                        )}
                    </Flex>
                    <Text opacity={0.9}>{store.name}</Text>
                    <Text fontSize="sm" opacity={0.7}>{store.region || "Sem região"} · {store.categories?.join(", ")}</Text>
                </Container>
            </Box>

            <Container px={4} maxW="container.lg" mt="-40px">
                {/* Revision banner */}
                {store.status === "revision" && (
                    <Box colorPalette="orange" bg="colorPalette.subtle" border="1px solid" borderColor="colorPalette.muted" borderRadius="xl" p={4} mb={4}>
                        <Flex align="start" gap={3}>
                            <Icon as={LuCircleAlert} boxSize="20px" color="colorPalette.fg" mt={0.5} />
                            <Box flex="1">
                                <Text fontSize="sm" fontWeight="600" color="colorPalette.fg" mb={1}>
                                    Revisão Solicitada pelo Administrador
                                </Text>
                                {store.adminComment && (
                                    <Text fontSize="sm" color="fg.default" mb={2}>
                                        &quot;{store.adminComment}&quot;
                                    </Text>
                                )}
                                <Text fontSize="xs" color="fg.muted">
                                    Faça as alterações necessárias e reenvie para revisão.
                                </Text>
                            </Box>
                        </Flex>
                    </Box>
                )}

                {/* Submit for review banner (draft/revision) */}
                {isDraftOrRevision && (
                    <Box
                        colorPalette="blue"
                        bg="colorPalette.subtle"
                        border="1px solid"
                        borderColor="colorPalette.muted"
                        borderRadius="xl"
                        p={4}
                        mb={4}
                    >
                        <Flex align="center" gap={3} flexWrap="wrap">
                            <Icon as={LuSend} boxSize="20px" color="colorPalette.fg" />
                            <Box flex="1" minW="200px">
                                <Text fontSize="sm" fontWeight="600" color="colorPalette.fg">
                                    {store.status === "draft" ? "Configure sua loja" : "Reenvie para revisão"}
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
                                    Preencha as informações da loja, cadastre seus produtos ou serviços e envie para revisão final do administrador.
                                </Text>
                            </Box>
                            {/* The wrapper carries the hover title: a disabled button
                                fires no mouse events, so a tooltip on it never shows. */}
                            <Box title={canSubmitForReview ? undefined : `Faltam: ${submitBlockers.join("; ")}`}>
                                <Button
                                    size="sm"
                                    colorPalette="blue"
                                    borderRadius="full"
                                    gap="8px"
                                    onClick={handleSubmitForReview}
                                    loading={submittingForReview}
                                    loadingText="Enviando..."
                                    px={4}
                                    disabled={!canSubmitForReview}
                                >
                                    <Icon as={LuSend} />
                                    Enviar para Revisão
                                </Button>
                            </Box>
                        </Flex>

                        {/* Hover text alone would be useless on a phone, where most
                            of this audience is — so the reasons are always visible. */}
                        {!canSubmitForReview && (
                            <Box mt={3} pt={3} borderTop="1px solid" borderColor="colorPalette.muted">
                                <Text fontSize="xs" fontWeight="600" color="colorPalette.fg" mb={2}>
                                    Falta preencher antes de enviar:
                                </Text>
                                <Flex direction="column" gap={1.5}>
                                    {submitBlockers.map((reason) => (
                                        <Flex key={reason} align="center" gap={2}>
                                            <Icon as={LuCircleAlert} boxSize="14px" color="orange.500" flexShrink={0} />
                                            <Text fontSize="xs" color="fg.default">{reason}</Text>
                                        </Flex>
                                    ))}
                                </Flex>
                            </Box>
                        )}
                    </Box>
                )}

                {/* Quick Stats */}
                <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={4}>
                    <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm" textAlign="center">
                        <Icon as={LuPackage} boxSize="24px" color="brand.primary" mb={2} />
                        <Text fontSize="2xl" fontWeight="800" color="fg.default">{userProducts.length}</Text>
                        <Text fontSize="xs" color="fg.muted">Produtos e serviços</Text>
                    </Box>
                    <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm" textAlign="center">
                        <Icon as={FaWhatsapp} boxSize="24px" color={hasWhatsApp ? "green.500" : "fg.muted"} mb={2} />
                        <Text fontSize="sm" fontWeight="600" color="fg.default">
                            {hasWhatsApp ? "Configurado" : "Pendente"}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">WhatsApp</Text>
                    </Box>
                </SimpleGrid>

                {/* WhatsApp Warning */}
                {!hasWhatsApp && (
                    <Box
                        colorPalette="yellow"
                        bg="colorPalette.subtle"
                        border="1px solid"
                        borderColor="colorPalette.muted"
                        borderRadius="xl"
                        p={4}
                        mb={4}
                    >
                        <Flex align="center" gap={3}>
                            <Icon as={FaWhatsapp} boxSize="20px" color="green.500" />
                            <Box flex="1">
                                <Text fontSize="sm" fontWeight="600" color="colorPalette.fg">
                                    Configure seu WhatsApp
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
                                    Os clientes enviam pedidos pelo WhatsApp. Vá em Configurações e adicione o número de WhatsApp da sua loja. Caso não possua, informe seu número pessoal.
                                </Text>
                            </Box>
                            <Button
                                size="sm"
                                p={3}
                                variant="outline"
                                colorPalette="yellow"
                                onClick={() => setActiveTab("settings")}
                            >
                                Configurar
                            </Button>
                        </Flex>
                    </Box>
                )}

                <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm">
                    {/* Tabs Header */}
                    <Flex
                        borderBottom="1px solid"
                        borderColor="border.default"
                        mb={6}
                        overflowX="auto"
                        css={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
                    >
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("products")}
                            color={activeTab === "products" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "products" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={{ base: 4, md: 6 }}
                            py={4}
                            fontWeight="600"
                            flexShrink={0}
                            data-tour="store-products-tab"
                        >
                            Produtos e Serviços
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("settings")}
                            color={activeTab === "settings" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "settings" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={{ base: 4, md: 6 }}
                            py={4}
                            fontWeight="600"
                            flexShrink={0}
                            data-tour="store-settings-tab"
                        >
                            Configurações
                            {!hasWhatsApp && (
                                <Flex
                                    as="span"
                                    ml={2}
                                    w="20px"
                                    h="20px"
                                    flexShrink={0}
                                    align="center"
                                    justify="center"
                                    borderRadius="full"
                                    bg="red.500"
                                    color="white"
                                    fontSize="sm"
                                    fontWeight="800"
                                    lineHeight="1"
                                    aria-label="Pendência nas configurações"
                                    title="Falta configurar o WhatsApp"
                                >
                                    !
                                </Flex>
                            )}
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("branding")}
                            color={activeTab === "branding" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "branding" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={{ base: 4, md: 6 }}
                            py={4}
                            fontWeight="600"
                            flexShrink={0}
                        >
                            Capa e Logotipo
                        </Button>
                    </Flex>

                    {/* Tabs Content */}
                    <Box display={activeTab === "products" ? "block" : "none"}>
                        <Flex justify="space-between" align="center" mb={6} mt={2}>
                            <Text fontSize="lg" fontWeight="bold">
                                Seus Produtos e Serviços ({userProducts.length})
                            </Text>
                            <Flex gap={2}>
                                {userProducts.length > 0 && store.status === "approved" && (
                                    <Link href="/my-store/metrics">
                                        <Button size="sm" px={4} variant="outline">
                                            <Icon as={LuChartNoAxesCombined} />
                                            Métricas
                                        </Button>
                                    </Link>
                                )}
                                <Link href="/my-store/products/new">
                                    <Button
                                        colorPalette="green"
                                        bg="brand.secondary"
                                        p={2}
                                        color="white"
                                        _hover={{ bg: "brand.secondary.dark" }}
                                        size="sm"
                                        data-tour="add-product-btn"
                                    >
                                        <Icon as={LuPlus} />
                                        Adicionar Produto ou Serviço
                                    </Button>
                                </Link>
                            </Flex>
                        </Flex>

                        {userProducts.length === 0 ? (
                            <Flex
                                direction="column"
                                align="center"
                                justify="center"
                                p={10}
                                bg="bg.panel"
                                borderRadius="lg"
                                border="2px dashed"
                                borderColor="border.default"
                            >
                                <Icon as={LuPackage} boxSize="48px" color="fg.muted" mb={4} />
                                <Text color="fg.muted" mb={2} fontWeight="600">
                                    Nenhum produto ou serviço cadastrado
                                </Text>
                                <Text color="fg.muted" mb={4} fontSize="sm">
                                    Comece adicionando seu primeiro produto ou serviço à loja.
                                </Text>
                                <Link href="/my-store/products/new">
                                    <Button
                                        colorPalette="blue"
                                        variant="outline"
                                        p={2}
                                    >
                                        Cadastrar Primeiro Produto ou Serviço
                                    </Button>
                                </Link>
                            </Flex>
                        ) : (
                            <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={6}>
                                {userProducts.map((product) => (
                                    <Box key={product.id} position="relative">
                                        <ProductCard product={product} />
                                        <Link href={`/my-store/products/${product.id}`}>
                                            <Button
                                                position="absolute"
                                                top={2}
                                                right={2}
                                                size="sm"
                                                colorPalette="blue"
                                                zIndex={2}
                                            >
                                                <Icon as={LuPencil} />
                                                Editar
                                            </Button>
                                        </Link>
                                    </Box>
                                ))}
                            </SimpleGrid>
                        )}
                    </Box>

                    <Box display={activeTab === "settings" ? "block" : "none"}>
                        <Box mb={6} p={4} colorPalette="blue" bg="colorPalette.subtle" borderRadius="lg" border="1px solid" borderColor="colorPalette.muted">
                            <Flex align="center" gap={2} mb={2}>
                                <Icon as={FaWhatsapp} color="green.600" />
                                <Text fontSize="sm" fontWeight="600" color="colorPalette.fg">
                                    Como funciona o WhatsApp na sua loja
                                </Text>
                            </Flex>
                            <Text fontSize="xs" color="fg.default" lineHeight="1.5">
                                Quando um cliente adicionar seus produtos ou serviços ao carrinho e finalizar o pedido,
                                uma mensagem formatada será gerada automaticamente e enviada para o número de WhatsApp
                                cadastrado aqui. Certifique-se de que o número está correto e com DDD.
                            </Text>
                        </Box>
                        <StoreForm initialData={store} onSuccess={() => user && fetchUserStores(user.uid)} />
                    </Box>

                    <Box display={activeTab === "branding" ? "block" : "none"}>
                        <Box mb={5} p={4} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                            <Text fontSize="sm" fontWeight="700" color="fg.default" mb={1}>
                                Ajuste visual da loja
                            </Text>
                            <Text fontSize="xs" color="fg.muted" lineHeight="1.6">
                                Recomendado: logotipo quadrado (1:1) em 512x512 px ou maior. Capa em proporção 16:9, idealmente 1600x900 px.
                            </Text>
                        </Box>

                        <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
                            <ImageUpload
                                label="Logotipo"
                                kind="storeLogo"
                                path={`stores/${user?.uid}/logo`}
                                currentImage={brandingLogo || undefined}
                                onImageUploaded={setBrandingLogo}
                            />
                            <ImageUpload
                                label="Capa"
                                kind="storeCover"
                                path={`stores/${user?.uid}/cover`}
                                currentImage={brandingCover || undefined}
                                onImageUploaded={setBrandingCover}
                            />
                        </SimpleGrid>

                        <Flex justify="flex-end" mt={6}>
                            <Button
                                bg="brand.primary"
                                color="white"
                                _hover={{ bg: "brand.primary.dark" }}
                                onClick={handleSaveBranding}
                                loading={savingBranding}
                                loadingText="Salvando..."
                            >
                                Salvar Capa e Logotipo
                            </Button>
                        </Flex>
                    </Box>
                </Box>
            </Container>
        </Box>
    );
}

// ─── Main Page Component ──────────────────────────────────────────────
function MyStorePage() {
    const { user, profile, loading: authLoading } = useAuthStore();
    const {
        userStores,
        selectedStoreId,
        loadingUserStores,
        storesOwnerId,
        error: storesError,
        fetchUserStores,
        selectStore,
        clearSelectedStore,
    } = useMarketplaceStore();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestedStoreId = searchParams.get("store");
    const [showRegistration, setShowRegistration] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user) {
            fetchUserStores(user.uid);
        }
    }, [user, authLoading, router, fetchUserStores]);

    // A notification names one store ("A loja X foi aprovada"); with several
    // stores, opening whichever one was last used would be the wrong answer.
    useEffect(() => {
        if (!requestedStoreId || requestedStoreId === selectedStoreId) return;
        if (!userStores.some((s) => s.id === requestedStoreId)) return;
        selectStore(requestedStoreId);
    }, [requestedStoreId, selectedStoreId, userStores, selectStore]);

    // `storesOwnerId !== user.uid` also covers the first paint after a second
    // account signs in on the same device, when the list still holds the
    // previous member’s stores.
    if (authLoading || loadingUserStores || (user && storesOwnerId !== user.uid)) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // A failed load leaves the list empty, which must never be mistaken for
    // "you have no store" — that would invite an owner of three shops to
    // register a fourth from scratch.
    if (storesError) {
        return (
            <Container px={4} maxW="container.md" py={12}>
                <Box textAlign="center" bg="bg.surface" p={{ base: 6, md: 8 }} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuCircleAlert} boxSize="48px" color="orange.500" mb={4} />
                    <Text fontSize="lg" fontWeight="600" color="fg.default" mb={2}>
                        Não conseguimos carregar suas lojas
                    </Text>
                    <Text color="fg.muted" mb={6}>
                        Isso costuma ser passageiro. Tente de novo — e se você estiver há muito
                        tempo sem usar o aplicativo, talvez precise entrar na sua conta novamente.
                        Suas lojas continuam salvas.
                    </Text>
                    <Flex gap={3} justify="center" flexWrap="wrap">
                        <Button
                            bg="brand.primary"
                            color="white"
                            _hover={{ bg: "brand.primary.dark" }}
                            minH="44px"
                            px={4}
                            onClick={() => user && fetchUserStores(user.uid)}
                        >
                            Tentar de novo
                        </Button>
                        <Link href="/login">
                            <Button variant="outline" minH="44px" px={4}>
                                Entrar novamente
                            </Button>
                        </Link>
                    </Flex>
                </Box>
            </Container>
        );
    }

    // Guard: only vendors, admins, or users with "vendedor" interest can access
    const canAccessStore =
        profile?.role === "vendedor" ||
        profile?.role === "administrador" ||
        profile?.interests?.includes("vendedor");

    if (userStores.length === 0 && !canAccessStore) {
        return (
            <Container px={4} maxW="container.md" py={8}>
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuStore} boxSize="64px" color="fg.muted" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2}>
                        Acesso Restrito
                    </Text>
                    <Text color="fg.muted" mb={6} maxW="400px" mx="auto">
                        Para abrir uma loja, primeiro indique seu interesse como vendedor no seu perfil.
                    </Text>
                    <Link href="/profile">
                        <Button bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }}>
                            Ir para Meu Perfil
                        </Button>
                    </Link>
                </Box>
            </Container>
        );
    }

    // --- REGISTRATION FORM (no stores, or the seller asked for another one) ---
    if (userStores.length === 0 || showRegistration) {
        const isAdditional = userStores.length > 0;
        return (
            <Box>
                {isAdditional && (
                    <Container px={4} maxW="container.md" pt={4}>
                        <BackToStoresButton onBack={() => setShowRegistration(false)} />
                    </Container>
                )}
                <RegistrationForm
                    isAdditional={isAdditional}
                    onRegistered={() => setShowRegistration(false)}
                />
            </Box>
        );
    }

    // --- SELECTED STORE DASHBOARD ---
    const selectedStore = userStores.find((s) => s.id === selectedStoreId);
    if (selectedStore) {
        return (
            <StoreDashboard store={selectedStore} onBack={clearSelectedStore} />
        );
    }

    // --- STORE LISTING: the hub where a seller opens another store ---
    return (
        <Container px={4} maxW="container.lg" py={8}>
            <Flex
                direction={{ base: "column", sm: "row" }}
                justify="space-between"
                align={{ base: "stretch", sm: "center" }}
                gap={4}
                mb={6}
            >
                <Box>
                    <Text fontSize="2xl" fontWeight="bold" color="fg.default">
                        Minhas Lojas
                    </Text>
                    <Text fontSize="sm" color="fg.muted">
                        {userStores.length} {userStores.length === 1 ? "loja cadastrada" : "lojas cadastradas"}
                    </Text>
                </Box>
                <Button
                    bg="brand.primary"
                    color="white"
                    _hover={{ bg: "brand.primary.dark" }}
                    minH="44px"
                    px={4}
                    gap="8px"
                    flexShrink={0}
                    onClick={() => setShowRegistration(true)}
                >
                    <Icon as={LuPlus} />
                    Solicitar Nova Loja
                </Button>
            </Flex>

            <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={4}>
                {userStores.map((store) => (
                    <StoreListingCard
                        key={store.id}
                        store={store}
                        onSelect={(id) => selectStore(id)}
                    />
                ))}
            </SimpleGrid>
        </Container>
    );
}

/**
 * `useSearchParams` needs a Suspense boundary; the store deep link from a
 * notification reads one. Same shape as the admin page.
 */
export default function MyStorePageWithParams() {
    return (
        <Suspense
            fallback={(
                <Flex h="100vh" align="center" justify="center">
                    <Spinner size="xl" color="brand.primary" />
                </Flex>
            )}
        >
            <MyStorePage />
        </Suspense>
    );
}
