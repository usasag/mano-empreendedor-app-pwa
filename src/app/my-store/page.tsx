"use client";

import { useEffect, useState } from "react";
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
import { useRouter } from "next/navigation";
import { StoreForm } from "@/features/marketplace/components/StoreForm";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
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
import { registerStore, submitStoreForReview } from "@/features/marketplace/services";
import { CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import type { Store, StoreStatus } from "@/types/store";
import { createLogger } from "@/lib/logger";
import type { IconType } from "react-icons/lib";

const log = createLogger("my-store");

const STATUS_MAP: Record<StoreStatus, { label: string; colorPalette: string; icon: IconType }> = {
    pending_registration: { label: "Aguardando Aprovacao", colorPalette: "blue", icon: LuClock },
    draft: { label: "Rascunho", colorPalette: "gray", icon: LuPencil },
    pending_review: { label: "Em Revisão", colorPalette: "yellow", icon: LuClock },
    approved: { label: "Aprovada", colorPalette: "green", icon: LuCircleCheck },
    revision: { label: "Revisão Solicitada", colorPalette: "orange", icon: LuCircleAlert },
    rejected: { label: "Rejeitada", colorPalette: "red", icon: LuCircleAlert },
};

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
                    <Icon as={status.icon} mr={1} />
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
function RegistrationForm() {
    const { user, profile } = useAuthStore();
    const { fetchUserStores } = useMarketplaceStore();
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
            await registerStore(user.uid, {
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
            fetchUserStores(user.uid);
        } catch (err) {
            log.error("Failed to register store:", err);
            toaster.error({ title: "Erro ao enviar solicitação." });
        } finally {
            setSubmittingReg(false);
        }
    };

    return (
        <Container maxW="container.md" py={8}>
            <Box textAlign="center" mb={8}>
                <Icon as={LuStore} boxSize="64px" color="fg.muted" mb={4} />
                <Text fontSize="2xl" fontWeight="bold" color="fg.default">
                    Solicitar Abertura de Loja
                </Text>
                <Text color="fg.muted" maxW="400px" mx="auto">
                    Preencha o formulário abaixo para solicitar a abertura da sua loja no Mercado LPA. Um administrador irá analisar sua solicitação.
                </Text>
            </Box>
            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <Flex direction="column" gap={5}>
                    <Box>
                        <Text fontWeight="600" mb={2}>Nome da Loja *</Text>
                        <Input
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Ex: Artesanatos da Maria"
                            padding={3}
                            borderRadius="lg"
                        />
                    </Box>
                    <Box>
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
                    <Box>
                        <Text fontWeight="600" mb={2}>Categorias de Produtos *</Text>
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
                        loadingText="Enviando..."
                        mt={2}
                    >
                        <Icon as={LuSend} mr={2} />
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
    const { userProducts, fetchUserStores, userStores } = useMarketplaceStore();
    const [activeTab, setActiveTab] = useState<"products" | "settings">("products");
    const [submittingForReview, setSubmittingForReview] = useState(false);

    const handleSubmitForReview = async () => {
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
    const showMultiStoreBack = userStores.length > 1;

    // --- PENDING REGISTRATION ---
    if (store.status === "pending_registration") {
        return (
            <Container maxW="container.md" py={8}>
                {showMultiStoreBack && (
                    <Button variant="ghost" size="sm" mb={4} onClick={onBack}>
                        <Icon as={LuArrowLeft} mr={2} />
                        Voltar para Minhas Lojas
                    </Button>
                )}
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuClock} boxSize="64px" color="blue.500" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2}>
                        Solicitação Enviada!
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Sua solicitação para abrir a loja &quot;{store.name}&quot; está sendo analisada por um administrador. Você será notificado quando houver uma atualização.
                    </Text>
                    <Box bg="blue.50" p={4} borderRadius="lg" maxW="400px" mx="auto">
                        <Text fontSize="sm" fontWeight="600" color="blue.800" mb={2}>Resumo da Solicitação</Text>
                        <Flex direction="column" gap={1} textAlign="left">
                            <Text fontSize="xs" color="blue.700"><strong>Nome:</strong> {store.name}</Text>
                            <Text fontSize="xs" color="blue.700"><strong>Objetivo:</strong> {store.goal}</Text>
                            <Text fontSize="xs" color="blue.700"><strong>Categorias:</strong> {store.categories?.join(", ")}</Text>
                        </Flex>
                    </Box>
                </Box>
            </Container>
        );
    }

    // --- REJECTED ---
    if (store.status === "rejected") {
        return (
            <Container maxW="container.md" py={8}>
                {showMultiStoreBack && (
                    <Button variant="ghost" size="sm" mb={4} onClick={onBack}>
                        <Icon as={LuArrowLeft} mr={2} />
                        Voltar para Minhas Lojas
                    </Button>
                )}
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuCircleAlert} boxSize="64px" color="red.500" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2} color="red.600">
                        Solicitação Rejeitada
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Infelizmente, sua solicitação para a loja &quot;{store.name}&quot; foi rejeitada.
                    </Text>
                    {store.adminComment && (
                        <Box bg="red.50" p={4} borderRadius="lg" maxW="400px" mx="auto" mb={4}>
                            <Text fontSize="sm" fontWeight="600" color="red.800" mb={1}>Comentário do Administrador:</Text>
                            <Text fontSize="sm" color="red.700">{store.adminComment}</Text>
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
            <Container maxW="container.md" py={8}>
                {showMultiStoreBack && (
                    <Button variant="ghost" size="sm" mb={4} onClick={onBack}>
                        <Icon as={LuArrowLeft} mr={2} />
                        Voltar para Minhas Lojas
                    </Button>
                )}
                <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuClock} boxSize="64px" color="yellow.500" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" mb={2}>
                        Loja Enviada para Revisão
                    </Text>
                    <Text color="fg.muted" mb={4} maxW="400px" mx="auto">
                        Sua loja &quot;{store.name}&quot; foi enviada para revisão final de um administrador. Você será notificado quando houver uma atualização.
                    </Text>
                    <Badge colorPalette="yellow" fontSize="sm" px={4} py={1}>
                        <Icon as={LuClock} mr={2} />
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
                    {showMultiStoreBack && (
                        <Button
                            variant="ghost"
                            size="sm"
                            color="white"
                            _hover={{ bg: "whiteAlpha.200" }}
                            mb={3}
                            onClick={onBack}
                        >
                            <Icon as={LuArrowLeft} mr={2} />
                            Voltar para Minhas Lojas
                        </Button>
                    )}
                    <Flex justify="space-between" align="center" mb={4}>
                        <Flex align="center" gap={3}>
                            <Text fontSize="2xl" fontWeight="bold">
                                {store.name}
                            </Text>
                            <Badge
                                colorPalette={storeStatus.colorPalette}
                                fontSize="xs"
                                px={2}
                                py={0.5}
                                borderRadius="full"
                            >
                                <Icon as={storeStatus.icon} mr={2} />
                                {storeStatus.label}
                            </Badge>
                        </Flex>
                        {store.status === "approved" && (
                            <Link href={`/marketplace/${store.id}`}>
                                <Button
                                    variant="outline"
                                    colorPalette="whiteAlpha"
                                    size="sm"
                                >
                                    <Icon as={LuEye} mr={2} />
                                    Ver Loja Pública
                                </Button>
                            </Link>
                        )}
                    </Flex>
                    <Text opacity={0.9}>{store.name}</Text>
                    <Text fontSize="sm" opacity={0.7}>{store.region || "Sem região"} · {store.categories?.join(", ")}</Text>
                </Container>
            </Box>

            <Container maxW="container.lg" mt="-40px">
                {/* Revision banner */}
                {store.status === "revision" && (
                    <Box bg="orange.50" border="1px solid" borderColor="orange.200" borderRadius="xl" p={4} mb={4}>
                        <Flex align="start" gap={3}>
                            <Icon as={LuCircleAlert} boxSize="20px" color="orange.600" mt={0.5} />
                            <Box flex="1">
                                <Text fontSize="sm" fontWeight="600" color="orange.800" mb={1}>
                                    Revisão Solicitada pelo Administrador
                                </Text>
                                {store.adminComment && (
                                    <Text fontSize="sm" color="orange.700" mb={2}>
                                        &quot;{store.adminComment}&quot;
                                    </Text>
                                )}
                                <Text fontSize="xs" color="orange.600">
                                    Faça as alterações necessárias e reenvie para revisão.
                                </Text>
                            </Box>
                        </Flex>
                    </Box>
                )}

                {/* Submit for review banner (draft/revision) */}
                {isDraftOrRevision && (
                    <Box bg="blue.50" border="1px solid" borderColor="blue.200" borderRadius="xl" p={4} mb={4}>
                        <Flex align="center" gap={3} flexWrap="wrap">
                            <Icon as={LuSend} boxSize="20px" color="blue.600" />
                            <Box flex="1">
                                <Text fontSize="sm" fontWeight="600" color="blue.800">
                                    {store.status === "draft" ? "Configure sua loja" : "Reenvie para revisão"}
                                </Text>
                                <Text fontSize="xs" color="blue.700">
                                    Preencha as informações da loja, adicione produtos e envie para revisão final do administrador.
                                </Text>
                            </Box>
                            <Button
                                size="sm"
                                bg="blue.500"
                                color="white"
                                p={2}
                                _hover={{ bg: "blue.600" }}
                                onClick={handleSubmitForReview}
                                loading={submittingForReview}
                                loadingText="Enviando..."
                            >
                                <Icon as={LuSend} mr={2} />
                                Enviar para Revisão
                            </Button>
                        </Flex>
                    </Box>
                )}

                {/* Quick Stats */}
                <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={4}>
                    <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm" textAlign="center">
                        <Icon as={LuPackage} boxSize="24px" color="brand.primary" mb={2} />
                        <Text fontSize="2xl" fontWeight="800" color="fg.default">{userProducts.length}</Text>
                        <Text fontSize="xs" color="fg.muted">Produtos</Text>
                    </Box>
                    <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm" textAlign="center">
                        <Icon as={FaWhatsapp} boxSize="24px" color={hasWhatsApp ? "green.500" : "gray.400"} mb={2} />
                        <Text fontSize="sm" fontWeight="600" color="fg.default">
                            {hasWhatsApp ? "Configurado" : "Pendente"}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">WhatsApp</Text>
                    </Box>
                </SimpleGrid>

                {/* WhatsApp Warning */}
                {!hasWhatsApp && (
                    <Box
                        bg="yellow.50"
                        border="1px solid"
                        borderColor="yellow.200"
                        borderRadius="xl"
                        p={4}
                        mb={4}
                    >
                        <Flex align="center" gap={3}>
                            <Icon as={FaWhatsapp} boxSize="20px" color="yellow.600" />
                            <Box flex="1">
                                <Text fontSize="sm" fontWeight="600" color="yellow.800">
                                    Configure seu WhatsApp
                                </Text>
                                <Text fontSize="xs" color="yellow.700">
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
                    <Flex borderBottom="1px solid" borderColor="border.default" mb={6}>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("products")}
                            color={activeTab === "products" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "products" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={6}
                            py={4}
                            fontWeight="600"
                        >
                            Produtos
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("settings")}
                            color={activeTab === "settings" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "settings" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={6}
                            py={4}
                            fontWeight="600"
                        >
                            Configuracoes
                            {!hasWhatsApp && (
                                <Badge colorPalette="red" ml={2} fontSize="2xs" borderRadius="full">!</Badge>
                            )}
                        </Button>
                    </Flex>

                    {/* Tabs Content */}
                    <Box>
                        {activeTab === "products" && (
                            <Box>
                                <Flex justify="space-between" align="center" mb={6} mt={2}>
                                    <Text fontSize="lg" fontWeight="bold">
                                        Seus Produtos ({userProducts.length})
                                    </Text>
                                    <Flex gap={2}>
                                        <Link href="/my-store/metrics">
                                            <Button size="sm" variant="outline">
                                                <Icon as={LuChartNoAxesCombined} mr={2} />
                                                Métricas
                                            </Button>
                                        </Link>
                                        <Link href="/my-store/products/new">
                                            <Button
                                                colorPalette="green"
                                                bg="brand.secondary"
                                                p={2}
                                                color="white"
                                                _hover={{ bg: "brand.secondary.dark" }}
                                                size="sm"
                                            >
                                                <Icon as={LuPlus} mr={2} />
                                                Adicionar Produto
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
                                            Nenhum produto cadastrado
                                        </Text>
                                        <Text color="fg.muted" mb={4} fontSize="sm">
                                            Comece adicionando seu primeiro produto a loja.
                                        </Text>
                                        <Link href="/my-store/products/new">
                                            <Button
                                                colorPalette="blue"
                                                variant="outline"
                                                p={2}
                                            >
                                                Cadastrar Primeiro Produto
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
                                                        <Icon as={LuPencil} mr={2} />
                                                        Editar
                                                    </Button>
                                                </Link>
                                            </Box>
                                        ))}
                                    </SimpleGrid>
                                )}
                            </Box>
                        )}
                        {activeTab === "settings" && (
                            <Box>
                                <Box mb={6} p={4} bg="blue.50" borderRadius="lg" border="1px solid" borderColor="blue.100">
                                    <Flex align="center" gap={2} mb={2}>
                                        <Icon as={FaWhatsapp} color="green.600" />
                                        <Text fontSize="sm" fontWeight="600" color="blue.800">
                                            Como funciona o WhatsApp na sua loja
                                        </Text>
                                    </Flex>
                                    <Text fontSize="xs" color="blue.700" lineHeight="1.5">
                                        Quando um cliente adicionar seus produtos ao carrinho e finalizar o pedido,
                                        uma mensagem formatada será gerada automaticamente e enviada para o número de WhatsApp
                                        cadastrado aqui. Certifique-se de que o número esta correto e com DDD.
                                    </Text>
                                </Box>
                                <StoreForm initialData={store} />
                            </Box>
                        )}
                    </Box>
                </Box>
            </Container>
        </Box>
    );
}

// ─── Main Page Component ──────────────────────────────────────────────
export default function MyStorePage() {
    const { user, profile, loading: authLoading } = useAuthStore();
    const {
        userStores,
        selectedStoreId,
        loadingUserStores,
        fetchUserStores,
        selectStore,
    } = useMarketplaceStore();
    const router = useRouter();
    const [showRegistration, setShowRegistration] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user) {
            fetchUserStores(user.uid);
        }
    }, [user, authLoading, router, fetchUserStores]);

    if (authLoading || loadingUserStores) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // Guard: only vendors, admins, or users with "vendedor" interest can access
    const canAccessStore =
        profile?.role === "vendedor" ||
        profile?.role === "administrador" ||
        profile?.interests?.includes("vendedor");

    if (userStores.length === 0 && !canAccessStore) {
        return (
            <Container maxW="container.md" py={8}>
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

    // --- REGISTRATION FORM (no stores or user explicitly wants to add another) ---
    if (userStores.length === 0 || showRegistration) {
        return (
            <Box>
                {userStores.length > 0 && (
                    <Container maxW="container.md" pt={4}>
                        <Button variant="ghost" size="sm" onClick={() => setShowRegistration(false)}>
                            <Icon as={LuArrowLeft} mr={2} />
                            Voltar para Minhas Lojas
                        </Button>
                    </Container>
                )}
                <RegistrationForm />
            </Box>
        );
    }

    // --- SELECTED STORE DASHBOARD ---
    const selectedStore = userStores.find((s) => s.id === selectedStoreId);
    if (selectedStore) {
        return (
            <StoreDashboard
                store={selectedStore}
                onBack={() => {
                    useMarketplaceStore.setState({ selectedStoreId: null });
                }}
            />
        );
    }

    // --- STORE LISTING (multiple stores, none selected) ---
    return (
        <Container maxW="container.lg" py={8}>
            <Flex justify="space-between" align="center" mb={6}>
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
                    size="sm"
                    onClick={() => setShowRegistration(true)}
                >
                    <Icon as={LuPlus} mr={2} />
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
