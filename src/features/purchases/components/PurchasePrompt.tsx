"use client";

import { useState, useEffect } from "react";
import {
    Box,
    Flex,
    Text,
    Button,
    Icon,
    VStack,
    Input,
} from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import { LuCheck, LuX, LuShoppingBag, LuCreditCard, LuCalendar, LuPlus, LuStore } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { usePurchasesStore, getPendingProductInfo, clearPendingProductInfo } from "../store";
import { createPurchase, PAYMENT_METHOD_OPTIONS } from "../services";
import { toaster } from "@/components/ui/toaster";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const MotionBox = motion.create(Box);

type Step = "bought" | "payment" | "delivery" | "additional";

interface PurchasePromptProps {
    onComplete: () => void;
    onAddAnother: () => void;
}

export function PurchasePrompt({ onComplete, onAddAnother }: PurchasePromptProps) {
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const { markPrompted, clearPendingProduct, hasPromptedForCurrentProduct } = usePurchasesStore();
    
    const [step, setStep] = useState<Step | null>(null);
    const [pendingInfo, setPendingInfo] = useState<{ productId: string; storeId: string; storeName: string; sellerId: string } | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<string>("");
    const [deliveryDate, setDeliveryDate] = useState<string>("");
    const [productName, setProductName] = useState("");
    const [productPrice, setProductPrice] = useState(0);
    const [showAddMore, setShowAddMore] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const info = getPendingProductInfo();
        if (info && !hasPromptedForCurrentProduct) {
            setPendingInfo(info);
            setStep("bought");
        }
    }, [hasPromptedForCurrentProduct]);

    const handleYes = () => {
        setStep("payment");
    };

    const handleNo = () => {
        clearPendingProductInfo();
        markPrompted();
        onComplete();
    };

    const handlePaymentSelect = (method: string) => {
        setPaymentMethod(method);
        setStep("delivery");
    };

    const handleDeliverySelect = (date: string) => {
        setDeliveryDate(date);
        setSaving(true);
        
        savePurchase(date).then(() => {
            setSaving(false);
            setShowAddMore(true);
        });
    };

    const savePurchase = async (deliveryDateStr: string) => {
        if (!user || !profile || !pendingInfo) return;

        try {
            let expectedDelivery: Date | undefined;
            if (deliveryDateStr && deliveryDateStr !== "nao_sei") {
                expectedDelivery = new Date(deliveryDateStr);
            }

            await createPurchase({
                buyerId: user.uid,
                sellerId: pendingInfo.sellerId,
                sellerName: "Vendedor", // We could fetch this from store
                storeId: pendingInfo.storeId,
                storeName: pendingInfo.storeName,
                items: [{
                    productId: pendingInfo.productId,
                    productName: "Produto",
                    quantity: 1,
                    price: 0,
                }],
                totalValue: 0,
                paymentMethod: paymentMethod as any,
                expectedDeliveryDate: expectedDelivery,
            });

            clearPendingProductInfo();
            markPrompted();
        } catch (error) {
            console.error("Failed to save purchase:", error);
            toaster.error({ title: "Erro ao salvar compra" });
        }
    };

    const handleAddAnother = () => {
        setShowAddMore(false);
        setStep("bought");
        setProductName("");
        setProductPrice(0);
        setPaymentMethod("");
        setDeliveryDate("");
        onAddAnother();
    };

    const handleFinish = () => {
        clearPendingProductInfo();
        markPrompted();
        onComplete();
    };

    if (!pendingInfo || !step) return null;

    return (
        <AnimatePresence>
            <Flex
                position="fixed"
                inset="0"
                zIndex="modal"
                align="center"
                justify="center"
                bg="blackAlpha.600"
                backdropFilter="blur(8px)"
                p="4"
            >
                <MotionBox
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                    bg="bg.surface"
                    borderRadius="24px"
                    boxShadow="2xl"
                    p="6"
                    maxW="420px"
                    w="100%"
                >
                    {showAddMore ? (
                        <VStack gap="4" textAlign="center">
                            <Flex
                                w="64px"
                                h="64px"
                                borderRadius="20px"
                                bg="green.500/10"
                                align="center"
                                justify="center"
                            >
                                <Icon as={LuCheck} boxSize="28px" color="green.500" />
                            </Flex>
                            <Text fontSize="lg" fontWeight="800">
                                Compra registrada!
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                                Que bom que você comprou! Quer registrar mais algo dessa mesma loja?
                            </Text>
                            <Flex gap="3" w="100%" mt="2">
                                <Button
                                    flex="1"
                                    variant="ghost"
                                    onClick={handleFinish}
                                >
                                    Não, obrigado
                                </Button>
                                <Button
                                    flex="1"
                                    bg="brand.primary"
                                    color="white"
                                    onClick={handleAddAnother}
                                >
                                    <Icon as={LuPlus} mr="2" />
                                    Adicionar mais
                                </Button>
                            </Flex>
                        </VStack>
                    ) : step === "bought" ? (
                        <VStack gap="4" textAlign="center">
                            <Flex
                                w="64px"
                                h="64px"
                                borderRadius="20px"
                                bg="brand.primary/10"
                                align="center"
                                justify="center"
                            >
                                <Icon as={LuShoppingBag} boxSize="28px" color="brand.primary" />
                            </Flex>
                            <Text fontSize="lg" fontWeight="800">
                                Comprou o produto?
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                                Você acabou de conversar com o vendedor da loja "{pendingInfo.storeName}". 
                                Conseguiu comprar o produto?
                            </Text>
                            <Flex gap="3" w="100%" mt="2">
                                <Button
                                    flex="1"
                                    variant="ghost"
                                    onClick={handleNo}
                                >
                                    <Icon as={LuX} mr="2" />
                                    Não ainda
                                </Button>
                                <Button
                                    flex="1"
                                    bg="brand.primary"
                                    color="white"
                                    onClick={handleYes}
                                >
                                    <Icon as={LuCheck} mr="2" />
                                    Sim!
                                </Button>
                            </Flex>
                        </VStack>
                    ) : step === "payment" ? (
                        <VStack gap="4" textAlign="center">
                            <Flex
                                w="64px"
                                h="64px"
                                borderRadius="20px"
                                bg="blue.500/10"
                                align="center"
                                justify="center"
                            >
                                <Icon as={LuCreditCard} boxSize="28px" color="blue.500" />
                            </Flex>
                            <Text fontSize="lg" fontWeight="800">
                                Como pagou?
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                                Escolha a forma de pagamento utilizada
                            </Text>
                            <Flex direction="column" gap="2" w="100%" mt="2">
                                {PAYMENT_METHOD_OPTIONS.map((method) => (
                                    <Button
                                        key={method.value}
                                        variant="ghost"
                                        justifyContent="flex-start"
                                        onClick={() => handlePaymentSelect(method.value)}
                                    >
                                        {method.label}
                                    </Button>
                                ))}
                            </Flex>
                        </VStack>
                    ) : step === "delivery" ? (
                        <VStack gap="4" textAlign="center">
                            <Flex
                                w="64px"
                                h="64px"
                                borderRadius="20px"
                                bg="purple.500/10"
                                align="center"
                                justify="center"
                            >
                                <Icon as={LuCalendar} boxSize="28px" color="purple.500" />
                            </Flex>
                            <Text fontSize="lg" fontWeight="800">
                                Quando chega?
                            </Text>
                            <Text fontSize="sm" color="fg.muted">
                                Quando você espera receber o produto?
                            </Text>
                            <Flex direction="column" gap="2" w="100%" mt="2">
                                <Input
                                    type="date"
                                    value={deliveryDate}
                                    onChange={(e) => setDeliveryDate(e.target.value)}
                                />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeliverySelect("nao_sei")}
                                >
                                    Não sei ainda
                                </Button>
                                {deliveryDate && (
                                    <Button
                                        bg="brand.primary"
                                        color="white"
                                        onClick={() => handleDeliverySelect(deliveryDate)}
                                        loading={saving}
                                    >
                                        Confirmar
                                    </Button>
                                )}
                            </Flex>
                        </VStack>
                    ) : null}

                    <Text fontSize="xs" color="fg.muted" mt="4" textAlign="center">
                        Registrar suas compras ajuda a mostrar o impacto do Mercado Pro-família na comunidade empreendedora!
                    </Text>
                </MotionBox>
            </Flex>
        </AnimatePresence>
    );
}
