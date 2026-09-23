"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Flex,
    Text,
    Icon,
    Button,
    Spinner,
    VStack,
    Badge,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuShoppingBag, LuCalendar, LuArrowDownLeft, LuArrowUpLeft, LuReceipt, LuPackage, LuStore } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { usePurchasesStore } from "../store";
import { PAYMENT_METHOD_LABELS } from "../constants";

const MotionBox = motion.create(Box);

type Tab = "purchases" | "sales";

export function PurchaseHistory() {
    const { t } = useLanguage();
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const { purchases, sales, loadPurchases, loadSales, loading, error } = usePurchasesStore();
    const [activeTab, setActiveTab] = useState<Tab>("purchases");

    const isSeller = profile?.role === "vendedor" || profile?.role === "administrador" || profile?.interests?.includes("vendedor");

    useEffect(() => {
        if (user) {
            loadPurchases(user.uid);
            if (isSeller) {
                loadSales(user.uid);
            }
        }
    }, [user, loadPurchases, loadSales, isSeller]);

    // Default to sales tab if user is only a seller
    useEffect(() => {
        if (isSeller && !profile?.interests?.includes("comprador")) {
            const timeout = setTimeout(() => setActiveTab("sales"), 0);
            return () => clearTimeout(timeout);
        }
    }, [isSeller, profile]);

    const items = activeTab === "purchases" ? purchases : sales;

    const retryLoad = () => {
        if (!user) return;
        if (activeTab === "purchases") {
            loadPurchases(user.uid);
        } else {
            loadSales(user.uid);
        }
    };

    const formatDate = (date: Date | undefined) => {
        if (!date) return "-";
        return new Date(date).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(value);
    };

    return (
        <Box>
            <Flex mb="4" gap="2">
                {(!isSeller || activeTab === "purchases") && (
                    <Button
                        size="sm"
                        flex={isSeller ? "1" : "1"}
                        bg={activeTab === "purchases" ? "brand.primary" : "bg.panel"}
                        color={activeTab === "purchases" ? "white" : "fg.default"}
                        onClick={() => setActiveTab("purchases")}
                    >
                        <Icon as={LuArrowDownLeft} mr="2" />
                        Compras
                    </Button>
                )}
                {isSeller && (
                    <Button
                        size="sm"
                        flex="1"
                        bg={activeTab === "sales" ? "brand.primary" : "bg.panel"}
                        color={activeTab === "sales" ? "white" : "fg.default"}
                        onClick={() => setActiveTab("sales")}
                    >
                        <Icon as={LuArrowUpLeft} mr="2" />
                        Vendas
                    </Button>
                )}
            </Flex>

            {loading ? (
                <Flex justify="center" py="8">
                    <Spinner size="lg" color="brand.primary" />
                </Flex>
            ) : error ? (
                <Box textAlign="center" py="8" px="4">
                    <Icon as={LuReceipt} boxSize="48px" color="fg.muted" mb="3" />
                    <Text color="fg.muted" fontSize="sm" mb="3">
                        {t("common.loadError")}
                    </Text>
                    <Button size="sm" bg="brand.primary" color="white" onClick={retryLoad}>
                        {t("common.retry")}
                    </Button>
                </Box>
            ) : items.length === 0 ? (
                <Box textAlign="center" py="8" px="4">
                    <Icon as={LuReceipt} boxSize="48px" color="fg.muted" mb="3" />
                    <Text color="fg.muted" fontSize="sm">
                        {activeTab === "purchases"
                            ? "Você ainda não registrou nenhuma compra."
                            : "Você ainda não realizou nenhuma venda registrada."}
                    </Text>
                    <Text color="fg.muted" fontSize="xs" mt="2">
                        Quando você compra de um vendedor pela Rede Pró-Família, a transação aparece aqui!
                    </Text>
                </Box>
            ) : (
                <VStack gap="3" align="stretch">
                    {items.map((item) => (
                        <MotionBox
                            key={item.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            bg="bg.panel"
                            borderRadius="lg"
                            p="4"
                            border="1px solid"
                            borderColor="border.default"
                        >
                            <Flex justify="space-between" align="flex-start" mb="2">
                                <Flex align="center" gap="2">
                                    <Icon
                                        as={activeTab === "purchases" ? LuStore : LuShoppingBag}
                                        color={activeTab === "purchases" ? "brand.primary" : "green.500"}
                                    />
                                    <Text fontWeight="600" fontSize="sm">
                                        {activeTab === "purchases" ? item.sellerName : "Venda"}
                                    </Text>
                                </Flex>
                                <Badge
                                    colorPalette={item.status === "completed" ? "green" : "yellow"}
                                    fontSize="xs"
                                >
                                    {item.status === "completed" ? "Concluída" : "Pendente"}
                                </Badge>
                            </Flex>

                            <Text fontSize="xs" color="fg.muted" mb="2">
                                {item.items?.length || 1} produto(s)
                            </Text>

                            <Flex justify="space-between" align="center">
                                <Flex align="center" gap="1" fontSize="xs" color="fg.muted">
                                    <Icon as={LuCalendar} boxSize="12px" />
                                    {formatDate(item.purchaseDate)}
                                </Flex>
                                <Text fontWeight="700" color="brand.primary" fontSize="sm">
                                    {formatCurrency(item.totalValue || 0)}
                                </Text>
                            </Flex>

                            {item.expectedDeliveryDate && (
                                <Flex align="center" gap="1" fontSize="xs" color="fg.muted" mt="2">
                                    <Icon as={LuPackage} boxSize="12px" />
                                    <Text>
                                        Chegada: {formatDate(item.expectedDeliveryDate)}
                                        {!item.actualDeliveryDate && item.status === "completed" && (
                                            <Text as="span" color="orange.500" ml="1">
                                                (prevista)
                                            </Text>
                                        )}
                                    </Text>
                                </Flex>
                            )}

                            {item.paymentMethod && item.paymentMethod !== "nao_informado" && (
                                <Text fontSize="xs" color="fg.muted" mt="1">
                                    Pagamento: {PAYMENT_METHOD_LABELS[item.paymentMethod] || item.paymentMethod}
                                </Text>
                            )}
                        </MotionBox>
                    ))}
                </VStack>
            )}
        </Box>
    );
}
