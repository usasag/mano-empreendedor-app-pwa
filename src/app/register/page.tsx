"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
    MdEmail,
    MdLock,
    MdPerson,
    MdLocationOn,
    MdVisibility,
    MdVisibilityOff,
    MdArrowBack,
    MdArrowForward,
} from "react-icons/md";
import { useAuthStore, type SignUpData } from "@/features/auth/store";
import type { BrazilRegion } from "@/types";
import { toaster, Toaster } from "@/components/ui/toaster";

const MotionBox = motion.create(Box);

const step1Schema = z.object({
    displayName: z.string().min(3, "Mínimo 3 caracteres"),
    email: z.string().email("Email inválido"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirmPassword: z.string().min(6, "Confirme sua senha"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
});

type Step1Form = z.infer<typeof step1Schema>;

const regions: { value: BrazilRegion; label: string; emoji: string }[] = [
    { value: "Norte", label: "Norte", emoji: "🌿" },
    { value: "Nordeste", label: "Nordeste", emoji: "☀️" },
    { value: "Centro-Oeste", label: "Centro-Oeste", emoji: "🌾" },
    { value: "Sudeste", label: "Sudeste", emoji: "🏙️" },
    { value: "Sul", label: "Sul", emoji: "🌲" },
];

export default function RegisterPage() {
    const router = useRouter();
    const { signUp, loading } = useAuthStore();
    const [step, setStep] = useState(1);
    const [showPassword, setShowPassword] = useState(false);
    const [step1Data, setStep1Data] = useState<Step1Form | null>(null);
    const [selectedRegion, setSelectedRegion] = useState<BrazilRegion | null>(null);
    const [nucleo, setNucleo] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<Step1Form>({
        resolver: zodResolver(step1Schema),
    });

    const onStep1Submit = (data: Step1Form) => {
        setStep1Data(data);
        setStep(2);
    };

    const onFinalSubmit = async () => {
        if (!step1Data || !selectedRegion) return;

        const data: SignUpData = {
            email: step1Data.email,
            password: step1Data.password,
            displayName: step1Data.displayName,
            region: selectedRegion,
            nucleo_local: nucleo,
        };

        try {
            await signUp(data);
            router.push("/");
        } catch {
            toaster.error({
                title: "Erro ao criar conta",
                description: "Tente novamente mais tarde.",
            });
        }
    };

    return (
        <Box
            minH="100dvh"
            bg="linear-gradient(180deg, #00ACC1 0%, #00838F 40%, #F8F9FA 40.1%)"
            display="flex"
            flexDirection="column"
        >
            <Toaster />

            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                px="24px"
                pt="48px"
                pb="36px"
                color="white"
            >
                <Link href="/login">
                    <Flex align="center" gap="6px" mb="16px" opacity={0.85}>
                        <Icon as={MdArrowBack} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            Voltar
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="2xl" fontWeight="900">
                    Criar Conta
                </Text>
                <Text fontSize="sm" opacity={0.8} mt="4px">
                    Passo {step} de 2
                </Text>

                {/* Progress bar */}
                <Box mt="16px" h="4px" bg="rgba(255,255,255,0.2)" borderRadius="full">
                    <MotionBox
                        h="4px"
                        bg="white"
                        borderRadius="full"
                        animate={{ width: step === 1 ? "50%" : "100%" }}
                        transition={{ duration: 0.4 }}
                    />
                </Box>
            </MotionBox>

            {/* Card */}
            <MotionBox
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                mx="auto"
                w="calc(100% - 32px)"
                maxW="420px"
                bg="white"
                borderRadius="24px"
                p="28px"
                boxShadow="0 8px 40px rgba(0,0,0,0.10)"
                flex="1"
                mb="40px"
            >
                {step === 1 ? (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="gray.800" mb="20px">
                            Seus dados
                        </Text>
                        <form onSubmit={handleSubmit(onStep1Submit)}>
                            <Flex direction="column" gap="14px">
                                {/* Name */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="gray.50"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.displayName ? "red.400" : "gray.100"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={MdPerson} boxSize="20px" color="gray.400" mr="10px" />
                                        <Input
                                            {...register("displayName")}
                                            placeholder="Nome completo"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "gray.400" }}
                                        />
                                    </Flex>
                                    {errors.displayName && (
                                        <Text fontSize="xs" color="red.500" mt="4px" ml="4px">
                                            {errors.displayName.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Email */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="gray.50"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.email ? "red.400" : "gray.100"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={MdEmail} boxSize="20px" color="gray.400" mr="10px" />
                                        <Input
                                            {...register("email")}
                                            type="email"
                                            placeholder="Seu email"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "gray.400" }}
                                        />
                                    </Flex>
                                    {errors.email && (
                                        <Text fontSize="xs" color="red.500" mt="4px" ml="4px">
                                            {errors.email.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Password */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="gray.50"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.password ? "red.400" : "gray.100"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={MdLock} boxSize="20px" color="gray.400" mr="10px" />
                                        <Input
                                            {...register("password")}
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Criar senha"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            flex="1"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "gray.400" }}
                                        />
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowPassword(!showPassword)}
                                            ml="8px"
                                            p={0}
                                            minW="auto"
                                        >
                                            <Icon as={showPassword ? MdVisibilityOff : MdVisibility} boxSize="20px" color="gray.400" />
                                        </Button>
                                    </Flex>
                                    {errors.password && (
                                        <Text fontSize="xs" color="red.500" mt="4px" ml="4px">
                                            {errors.password.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Confirm Password */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="gray.50"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.confirmPassword ? "red.400" : "gray.100"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={MdLock} boxSize="20px" color="gray.400" mr="10px" />
                                        <Input
                                            {...register("confirmPassword")}
                                            type="password"
                                            placeholder="Confirmar senha"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "gray.400" }}
                                        />
                                    </Flex>
                                    {errors.confirmPassword && (
                                        <Text fontSize="xs" color="red.500" mt="4px" ml="4px">
                                            {errors.confirmPassword.message}
                                        </Text>
                                    )}
                                </Box>

                                <Button
                                    type="submit"
                                    w="100%"
                                    bg="linear-gradient(135deg, #00ACC1 0%, #26C6DA 100%)"
                                    color="white"
                                    py="15px"
                                    borderRadius="14px"
                                    fontWeight="700"
                                    fontSize="md"
                                    mt="8px"
                                    _hover={{ opacity: 0.9 }}
                                >
                                    <Flex justify="center" align="center" gap="8px">
                                        <Text>Próximo</Text>
                                        <Icon as={MdArrowForward} boxSize="20px" />
                                    </Flex>
                                </Button>
                            </Flex>
                        </form>
                    </>
                ) : (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="gray.800" mb="4px">
                            Sua Região
                        </Text>
                        <Text fontSize="sm" color="gray.500" mb="20px">
                            Selecione a região e o núcleo local ao qual você pertence
                        </Text>

                        <Flex direction="column" gap="10px" mb="20px">
                            {regions.map((r) => (
                                <Box
                                    key={r.value}
                                    as="button"
                                    onClick={() => setSelectedRegion(r.value)}
                                    bg={selectedRegion === r.value ? "teal.50" : "gray.50"}
                                    border="1.5px solid"
                                    borderColor={selectedRegion === r.value ? "brand.secondary" : "gray.100"}
                                    borderRadius="14px"
                                    py="14px"
                                    px="16px"
                                    cursor="pointer"
                                    transition="all 0.2s"
                                    textAlign="left"
                                    _hover={{ borderColor: "brand.secondary" }}
                                >
                                    <Flex align="center" gap="12px">
                                        <Text fontSize="xl">{r.emoji}</Text>
                                        <Text
                                            fontWeight={selectedRegion === r.value ? "700" : "500"}
                                            color={selectedRegion === r.value ? "brand.secondary.dark" : "gray.600"}
                                            fontSize="md"
                                        >
                                            {r.label}
                                        </Text>
                                    </Flex>
                                </Box>
                            ))}
                        </Flex>

                        {/* Núcleo */}
                        <Box mb="20px">
                            <Text fontSize="sm" fontWeight="600" color="gray.600" mb="8px">
                                Núcleo Local (opcional)
                            </Text>
                            <Flex
                                align="center"
                                bg="gray.50"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor="gray.100"
                                px="14px"
                                _focusWithin={{ borderColor: "brand.secondary" }}
                            >
                                <Icon as={MdLocationOn} boxSize="20px" color="gray.400" mr="10px" />
                                <Input
                                    value={nucleo}
                                    onChange={(e) => setNucleo(e.target.value)}
                                    placeholder="Nome do seu núcleo"
                                    border="none"
                                    bg="transparent"
                                    py="13px"
                                    px="0"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    _placeholder={{ color: "gray.400" }}
                                />
                            </Flex>
                        </Box>

                        <Flex gap="12px">
                            <Button
                                onClick={() => setStep(1)}
                                flex="1"
                                bg="gray.100"
                                color="gray.700"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ bg: "gray.200" }}
                            >
                                Voltar
                            </Button>
                            <Button
                                onClick={onFinalSubmit}
                                flex="2"
                                bg="linear-gradient(135deg, #00ACC1 0%, #26C6DA 100%)"
                                color="white"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="700"
                                opacity={!selectedRegion ? 0.6 : 1}
                                _hover={{ opacity: 0.9 }}
                                loading={loading}
                                disabled={!selectedRegion || loading}
                            >
                                {!loading && "Criar Conta"}
                            </Button>
                        </Flex>
                    </>
                )}

                {/* Login Link */}
                <Flex justify="center" mt="24px" gap="6px">
                    <Text fontSize="sm" color="gray.500">
                        Já tem conta?
                    </Text>
                    <Link href="/login">
                        <Text fontSize="sm" fontWeight="700" color="brand.secondary">
                            Entrar
                        </Text>
                    </Link>
                </Flex>
            </MotionBox>
        </Box>
    );
}
