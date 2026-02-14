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
    Spinner,
    SimpleGrid,
    Separator,
    Input,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuShieldCheck,
    LuStore,
    LuBookOpen,
    LuUsers,
    LuCheck,
    LuX,
    LuSearch,
    LuEye,
} from "react-icons/lu";
import { useRequireRole } from "@/features/auth/hooks";
import {
    listAllStores,
    updateStoreStatus,
    listAllProducts,
    updateProductStatus,
} from "@/features/marketplace/services";
import { listCourses } from "@/features/learn/services";
import { collection, getDocs, query, orderBy, limit, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import type { Store, Product, StoreStatus } from "@/types/store";
import type { Course } from "@/types/course";
import type { UserProfile } from "@/types/user";
import Link from "next/link";

const MotionBox = motion.create(Box);

const statusColors: Record<string, string> = {
    pending: "yellow",
    approved: "green",
    rejected: "red",
    draft: "gray",
};

const statusLabels: Record<string, string> = {
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
    draft: "Rascunho",
};

export default function AdminPage() {
    const { loading, initialized, profile } = useRequireRole(["admin"]);
    const [activeTab, setActiveTab] = useState<"stores" | "products" | "courses" | "users">("stores");
    const [stores, setStores] = useState<Store[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (initialized && !loading && profile?.role === "admin") {
            loadData();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialized, loading, profile]);

    const loadData = async () => {
        setLoadingData(true);
        try {
            const [storesData, productsData, coursesData, usersData] = await Promise.all([
                listAllStores(100),
                listAllProducts({}, 100),
                loadAllCourses(),
                loadAllUsers(),
            ]);
            setStores(storesData);
            setProducts(productsData);
            setCourses(coursesData);
            setUsers(usersData);
        } catch (err) {
            console.error("Failed to load admin data:", err);
            toaster.error({ title: "Erro ao carregar dados." });
        } finally {
            setLoadingData(false);
        }
    };

    const loadAllCourses = async (): Promise<Course[]> => {
        const q = query(collection(db, "courses"), orderBy("createdAt", "desc"), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Course[];
    };

    const loadAllUsers = async (): Promise<UserProfile[]> => {
        const q = query(collection(db, "users"), orderBy("createdAt", "desc"), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ uid: d.id, ...d.data() })) as UserProfile[];
    };

    const handleStoreStatus = async (storeId: string, status: StoreStatus) => {
        try {
            await updateStoreStatus(storeId, status);
            setStores((prev) =>
                prev.map((s) => (s.id === storeId ? { ...s, status } : s))
            );
            toaster.success({ title: `Loja ${statusLabels[status].toLowerCase()}.` });
        } catch {
            toaster.error({ title: "Erro ao atualizar status da loja." });
        }
    };

    const handleProductStatus = async (productId: string, status: StoreStatus) => {
        try {
            await updateProductStatus(productId, status);
            setProducts((prev) =>
                prev.map((p) => (p.id === productId ? { ...p, status } : p))
            );
            toaster.success({ title: `Produto ${statusLabels[status].toLowerCase()}.` });
        } catch {
            toaster.error({ title: "Erro ao atualizar status do produto." });
        }
    };

    const handleCourseStatus = async (courseId: string, status: string) => {
        try {
            const docRef = doc(db, "courses", courseId);
            await updateDoc(docRef, { status });
            setCourses((prev) =>
                prev.map((c) => (c.id === courseId ? { ...c, status: status as Course["status"] } : c))
            );
            toaster.success({ title: `Curso ${statusLabels[status]?.toLowerCase() || status}.` });
        } catch {
            toaster.error({ title: "Erro ao atualizar status do curso." });
        }
    };

    const handleUserRole = async (uid: string, role: string) => {
        try {
            const docRef = doc(db, "users", uid);
            await updateDoc(docRef, { role });
            setUsers((prev) =>
                prev.map((u) => (u.uid === uid ? { ...u, role: role as UserProfile["role"] } : u))
            );
            toaster.success({ title: `Papel do usuario atualizado para ${role}.` });
        } catch {
            toaster.error({ title: "Erro ao atualizar papel do usuario." });
        }
    };

    if (loading || !initialized) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    const filteredStores = stores.filter((s) =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredProducts = products.filter((p) =>
        p.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredCourses = courses.filter((c) =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const filteredUsers = users.filter(
        (u) =>
            u.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const pendingStores = stores.filter((s) => s.status === "pending").length;
    const pendingProducts = products.filter((p) => p.status === "pending").length;
    const pendingCourses = courses.filter((c) => c.status === "pending").length;

    const tabs = [
        { key: "stores", label: "Lojas", icon: LuStore, count: stores.length, pending: pendingStores },
        { key: "products", label: "Produtos", icon: LuStore, count: products.length, pending: pendingProducts },
        { key: "courses", label: "Cursos", icon: LuBookOpen, count: courses.length, pending: pendingCourses },
        { key: "users", label: "Usuarios", icon: LuUsers, count: users.length, pending: 0 },
    ];

    return (
        <Box pb="100px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #EF4444 0%, #DC2626 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.xl">
                    <Flex align="center" gap={3} mb={2}>
                        <Icon as={LuShieldCheck} boxSize="28px" />
                        <Text fontSize="2xl" fontWeight="800">
                            Painel Administrativo
                        </Text>
                    </Flex>
                    <Text fontSize="sm" opacity={0.85}>
                        Gerencie lojas, produtos, cursos e usuarios da plataforma.
                    </Text>
                </Container>
            </Box>

            <Container maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
                {/* Stats */}
                <MotionBox
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    bg="bg.surface"
                    borderRadius="xl"
                    boxShadow="sm"
                    p={4}
                    mb={6}
                >
                    <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                        {tabs.map((tab) => (
                            <Flex
                                key={tab.key}
                                as="button"
                                direction="column"
                                align="center"
                                p={4}
                                borderRadius="lg"
                                bg={activeTab === tab.key ? "brand.primary/10" : "transparent"}
                                border={activeTab === tab.key ? "2px solid" : "2px solid transparent"}
                                borderColor={activeTab === tab.key ? "brand.primary" : "transparent"}
                                cursor="pointer"
                                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                                transition="all 0.15s"
                                _hover={{ bg: "bg.panel" }}
                            >
                                <Icon as={tab.icon} boxSize="24px" color="fg.muted" mb={2} />
                                <Text fontWeight="800" fontSize="xl">{tab.count}</Text>
                                <Text fontSize="xs" color="fg.muted">{tab.label}</Text>
                                {tab.pending > 0 && (
                                    <Badge colorPalette="yellow" mt={1} fontSize="xs">
                                        {tab.pending} pendentes
                                    </Badge>
                                )}
                            </Flex>
                        ))}
                    </SimpleGrid>
                </MotionBox>

                {/* Search */}
                <Flex mb={4} gap={3} align="center">
                    <Box position="relative" flex="1">
                        <Icon as={LuSearch} position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" boxSize="18px" />
                        <Input
                            pl={10}
                            placeholder="Buscar..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            borderRadius="xl"
                            bg="bg.surface"
                        />
                    </Box>
                    <Button variant="outline" size="sm" onClick={loadData} loading={loadingData}>
                        Atualizar
                    </Button>
                </Flex>

                {loadingData ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" overflow="hidden">
                        {/* STORES TAB */}
                        {activeTab === "stores" && (
                            <Box>
                                <Box px={5} py={4} bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
                                    <Text fontWeight="700">Lojas ({filteredStores.length})</Text>
                                </Box>
                                {filteredStores.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhuma loja encontrada.</Text>
                                ) : (
                                    filteredStores.map((store, idx) => (
                                        <Box key={store.id}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Flex align="center" gap={2}>
                                                        <Text fontWeight="600" fontSize="sm">{store.name}</Text>
                                                        <Badge colorPalette={statusColors[store.status]} fontSize="xs">
                                                            {statusLabels[store.status]}
                                                        </Badge>
                                                    </Flex>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        {store.region} | {store.categories?.join(", ") || "Sem categoria"}
                                                    </Text>
                                                </Box>
                                                <Flex gap={2}>
                                                    <Link href={`/marketplace/${store.id}`}>
                                                        <Button size="xs" variant="outline">
                                                            <Icon as={LuEye} mr={1} /> Ver
                                                        </Button>
                                                    </Link>
                                                    {store.status !== "approved" && (
                                                        <Button
                                                            size="xs"
                                                            bg="green.500"
                                                            color="white"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => handleStoreStatus(store.id, "approved")}
                                                        >
                                                            <Icon as={LuCheck} mr={1} /> Aprovar
                                                        </Button>
                                                    )}
                                                    {store.status !== "rejected" && (
                                                        <Button
                                                            size="xs"
                                                            bg="red.500"
                                                            color="white"
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => handleStoreStatus(store.id, "rejected")}
                                                        >
                                                            <Icon as={LuX} mr={1} /> Rejeitar
                                                        </Button>
                                                    )}
                                                </Flex>
                                            </Flex>
                                            {idx < filteredStores.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}

                        {/* PRODUCTS TAB */}
                        {activeTab === "products" && (
                            <Box>
                                <Box px={5} py={4} bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
                                    <Text fontWeight="700">Produtos ({filteredProducts.length})</Text>
                                </Box>
                                {filteredProducts.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhum produto encontrado.</Text>
                                ) : (
                                    filteredProducts.map((product, idx) => (
                                        <Box key={product.id}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Flex align="center" gap={2}>
                                                        <Text fontWeight="600" fontSize="sm">{product.title}</Text>
                                                        <Badge colorPalette={statusColors[product.status]} fontSize="xs">
                                                            {statusLabels[product.status]}
                                                        </Badge>
                                                    </Flex>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        Loja: {product.storeName} | R$ {product.price?.toFixed(2)}
                                                    </Text>
                                                </Box>
                                                <Flex gap={2}>
                                                    {product.status !== "approved" && (
                                                        <Button
                                                            size="xs"
                                                            bg="green.500"
                                                            color="white"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => handleProductStatus(product.id, "approved")}
                                                        >
                                                            <Icon as={LuCheck} mr={1} /> Aprovar
                                                        </Button>
                                                    )}
                                                    {product.status !== "rejected" && (
                                                        <Button
                                                            size="xs"
                                                            bg="red.500"
                                                            color="white"
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => handleProductStatus(product.id, "rejected")}
                                                        >
                                                            <Icon as={LuX} mr={1} /> Rejeitar
                                                        </Button>
                                                    )}
                                                </Flex>
                                            </Flex>
                                            {idx < filteredProducts.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}

                        {/* COURSES TAB */}
                        {activeTab === "courses" && (
                            <Box>
                                <Box px={5} py={4} bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
                                    <Text fontWeight="700">Cursos ({filteredCourses.length})</Text>
                                </Box>
                                {filteredCourses.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhum curso encontrado.</Text>
                                ) : (
                                    filteredCourses.map((course, idx) => (
                                        <Box key={course.id}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Flex align="center" gap={2}>
                                                        <Text fontWeight="600" fontSize="sm">{course.title}</Text>
                                                        <Badge colorPalette={statusColors[course.status]} fontSize="xs">
                                                            {statusLabels[course.status] || course.status}
                                                        </Badge>
                                                    </Flex>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        Instrutor: {course.instructorName} | {course.enrollmentCount} alunos
                                                    </Text>
                                                </Box>
                                                <Flex gap={2}>
                                                    <Link href={`/learn/${course.id}`}>
                                                        <Button size="xs" variant="outline">
                                                            <Icon as={LuEye} mr={1} /> Ver
                                                        </Button>
                                                    </Link>
                                                    {course.status !== "approved" && (
                                                        <Button
                                                            size="xs"
                                                            bg="green.500"
                                                            color="white"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => handleCourseStatus(course.id, "approved")}
                                                        >
                                                            <Icon as={LuCheck} mr={1} /> Aprovar
                                                        </Button>
                                                    )}
                                                    {course.status !== "rejected" && (
                                                        <Button
                                                            size="xs"
                                                            bg="red.500"
                                                            color="white"
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => handleCourseStatus(course.id, "rejected")}
                                                        >
                                                            <Icon as={LuX} mr={1} /> Rejeitar
                                                        </Button>
                                                    )}
                                                </Flex>
                                            </Flex>
                                            {idx < filteredCourses.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}

                        {/* USERS TAB */}
                        {activeTab === "users" && (
                            <Box>
                                <Box px={5} py={4} bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
                                    <Text fontWeight="700">Usuarios ({filteredUsers.length})</Text>
                                </Box>
                                {filteredUsers.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhum usuario encontrado.</Text>
                                ) : (
                                    filteredUsers.map((u, idx) => (
                                        <Box key={u.uid}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Text fontWeight="600" fontSize="sm">{u.displayName || "Sem nome"}</Text>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        {u.email} | {u.region || "Sem regiao"}
                                                    </Text>
                                                </Box>
                                                <Flex gap={2} align="center">
                                                    <Badge colorPalette="blue" fontSize="xs" textTransform="capitalize">
                                                        {u.role}
                                                    </Badge>
                                                    <select
                                                        value={u.role}
                                                        onChange={(e) => handleUserRole(u.uid, e.target.value)}
                                                        style={{
                                                            padding: "4px 8px",
                                                            borderRadius: "6px",
                                                            border: "1px solid #e2e8f0",
                                                            fontSize: "12px",
                                                        }}
                                                    >
                                                        <option value="member">Member</option>
                                                        <option value="vendor">Vendor</option>
                                                        <option value="instructor">Instructor</option>
                                                        <option value="moderator">Moderator</option>
                                                        <option value="admin">Admin</option>
                                                    </select>
                                                </Flex>
                                            </Flex>
                                            {idx < filteredUsers.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}
                    </Box>
                )}
            </Container>
        </Box>
    );
}
