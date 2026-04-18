"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
    LuMail,
    LuLock,
    LuUser,
    LuPhone,
    LuMapPin,
    LuEye,
    LuEyeOff,
    LuArrowLeft,
    LuArrowRight,
} from "react-icons/lu";
import { useAuthStore, type SignUpData } from "@/features/auth/store";
import type { UDVRegion, UserInterest } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { REGIONS, getNucleosByRegion, INTEREST_OPTIONS } from "@/lib/constants";
import { fetchStates, fetchCitiesByState, type IBGEState, type IBGECity } from "@/lib/ibge";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import { isOutsideBrazilRegion } from "@/lib/constants";

const MotionBox = motion.create(Box);

const step1Schema = z.object({
    displayName: z.string().min(3, "Mínimo 3 caracteres"),
    email: z.string().email("Email inválido"),
    phone: z.string().min(10, "Telefone inválido (mín. 10 dígitos)").max(15, "Telefone inválido"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirmPassword: z.string().min(6, "Confirme sua senha"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
});

type Step1Form = z.infer<typeof step1Schema>;

export default function RegisterPage() {
    const router = useRouter();
    const { signUp, loading } = useAuthStore();
    const [step, setStep] = useState(1);
    const [showPassword, setShowPassword] = useState(false);
    const [step1Data, setStep1Data] = useState<Step1Form | null>(null);
    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [nucleo, setNucleo] = useState("");
    const [selectedInterests, setSelectedInterests] = useState<UserInterest[]>([]);
    const [states, setStates] = useState<IBGEState[]>([]);
    const [selectedState, setSelectedState] = useState<IBGEState | null>(null);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [selectedCity, setSelectedCity] = useState("");
    const [loadingStates, setLoadingStates] = useState(true);
    const [loadingCities, setLoadingCities] = useState(false);
    const [outsideBrazil, setOutsideBrazil] = useState(false);
    const [outsideBrazilLocation, setOutsideBrazilLocation] = useState("");

    useEffect(() => {
        fetchStates()
            .then(setStates)
            .catch(() => toaster.error({ title: "Erro ao carregar estados" }))
            .finally(() => setLoadingStates(false));
    }, []);

    useEffect(() => {
        if (selectedState) {
            fetchCitiesByState(selectedState.id)
                .then(setCities)
                .catch(() => toaster.error({ title: "Erro ao carregar cidades" }))
                .finally(() => setLoadingCities(false));
        }
    }, [selectedState]);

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

    const toggleInterest = (interest: UserInterest) => {
        setSelectedInterests((prev) =>
            prev.includes(interest)
                ? prev.filter((i) => i !== interest)
                : [...prev, interest]
        );
    };

    const onFinalSubmit = async () => {
        if (!step1Data || !selectedRegion) return;
        if (outsideBrazil && !outsideBrazilLocation.trim()) {
            toaster.error({ title: "Informe onde você mora (cidade, estado, país)." });
            return;
        }
        if (!outsideBrazil && (!selectedState || !selectedCity)) {
            toaster.error({ title: "Selecione estado e cidade." });
            return;
        }

        const data: SignUpData = {
            email: step1Data.email,
            password: step1Data.password,
            displayName: step1Data.displayName,
            phone: step1Data.phone,
            region: selectedRegion,
            nucleo_local: nucleo,
            state: outsideBrazil ? "" : (selectedState?.sigla || ""),
            stateName: outsideBrazil ? "" : (selectedState?.nome || ""),
            city: outsideBrazil ? "" : selectedCity,
            outsideBrazil,
            outsideBrazilLocation: outsideBrazil ? outsideBrazilLocation.trim() : "",
            interests: selectedInterests,
        };

        try {
            await signUp(data);
            if (selectedInterests.includes("vendedor")) {
                toaster.success({
                    title: "Conta criada!",
                    description: "Vamos cadastrar sua loja.",
                });
                router.push("/my-store");
            } else {
                router.push("/");
            }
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
            bg="linear-gradient(180deg, #14B8A6 0%, #0D9488 40%, var(--chakra-colors-bg-canvas) 40.1%)"
            display="flex"
            flexDirection="column"
        >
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
                        <Icon as={LuArrowLeft} boxSize="20px" />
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
                bg="bg.surface"
                borderRadius="24px"
                p="28px"
                boxShadow="elevated"
                flex="1"
                mb="40px"
            >
                {step === 1 ? (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="fg.default" mb="20px">
                            Seus dados
                        </Text>
                        <form onSubmit={handleSubmit(onStep1Submit)}>
                            <Flex direction="column" gap="14px">
                                {/* Name */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.displayName ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={LuUser} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("displayName")}
                                            placeholder="Nome completo"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    {errors.displayName && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.displayName.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Email */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.email ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={LuMail} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("email")}
                                            type="email"
                                            placeholder="Seu email"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    {errors.email && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.email.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Phone */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.phone ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={LuPhone} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("phone")}
                                            type="tel"
                                            placeholder="Telefone (ex: 11999998888)"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    {errors.phone && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.phone.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Password */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.password ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={LuLock} boxSize="20px" color="fg.muted" mr="10px" />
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
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowPassword(!showPassword)}
                                            ml="8px"
                                            p={0}
                                            minW="auto"
                                        >
                                            <Icon as={showPassword ? LuEyeOff : LuEye} boxSize="20px" color="fg.muted" />
                                        </Button>
                                    </Flex>
                                    {errors.password && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.password.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Confirm Password */}
                                <Box>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.confirmPassword ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "brand.secondary" }}
                                    >
                                        <Icon as={LuLock} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("confirmPassword")}
                                            type="password"
                                            placeholder="Confirmar senha"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    {errors.confirmPassword && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.confirmPassword.message}
                                        </Text>
                                    )}
                                </Box>

                                <Button
                                    type="submit"
                                    w="100%"
                                    bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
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
                                        <Icon as={LuArrowRight} boxSize="20px" />
                                    </Flex>
                                </Button>
                            </Flex>
                        </form>
                    </>
                ) : (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="fg.default" mb="4px">
                            Sua Região e Interesses
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mb="20px">
                            Selecione sua região, núcleo e como deseja participar
                        </Text>

                        {/* Region Dropdown */}
                        <Box mb="14px">
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                Região
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedRegion ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={loadingStates}>
                                <NativeSelectField
                                    value={selectedRegion}
                                    onChange={(e) => {
                                        const nextRegion = e.currentTarget.value as UDVRegion;
                                        const autoOutside = isOutsideBrazilRegion(nextRegion);
                                        setSelectedRegion(nextRegion);
                                        setNucleo("");
                                        if (autoOutside) {
                                            setOutsideBrazil(true);
                                            setSelectedState(null);
                                            setSelectedCity("");
                                            setCities([]);
                                        }
                                    }}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">Selecione sua região</option>
                                    {REGIONS.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* Núcleo Dropdown */}
                        <Box mb="14px">
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                Núcleo Local (opcional)
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor="border.default"
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={!selectedRegion}>
                                <NativeSelectField
                                    value={nucleo}
                                    onChange={(e) => setNucleo(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{!selectedRegion ? "Selecione uma região primeiro" : "Selecione seu núcleo"}</option>
                                    {getNucleosByRegion(selectedRegion).map((n) => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* Outside Brazil toggle + State/Location */}
                        <Box mb="14px">
                            <Checkbox
                                checked={outsideBrazil}
                                onCheckedChange={(e) => {
                                    const checked = Boolean(e.checked);
                                    setOutsideBrazil(checked);
                                    if (checked) {
                                        setSelectedState(null);
                                        setSelectedCity("");
                                        setCities([]);
                                    } else {
                                        setOutsideBrazilLocation("");
                                    }
                                }}
                                mb="10px"
                            >
                                Não moro no Brasil
                            </Checkbox>

                            {outsideBrazil ? (
                                <>
                                    <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                        Onde você mora?
                                    </Text>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={outsideBrazilLocation ? "brand.secondary" : "border.default"}
                                        px="14px"
                                    >
                                        <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            value={outsideBrazilLocation}
                                            onChange={(e) => setOutsideBrazilLocation(e.target.value)}
                                            placeholder="Onde você mora? (cidade, estado, país)"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                </>
                            ) : (
                                <>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                Estado
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedState ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none">
                                <NativeSelectField
                                    value={selectedState?.id?.toString() || ""}
                                    onChange={(e) => {
                                        const state = states.find(s => s.id === Number(e.currentTarget.value));
                                        setSelectedCity("");
                                        setCities([]);
                                        setLoadingCities(Boolean(state));
                                        setSelectedState(state || null);
                                    }}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{loadingStates ? "Carregando..." : "Selecione seu estado"}</option>
                                    {states.map((s) => (
                                        <option key={s.id} value={s.id}>{s.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                                </>
                            )}
                        </Box>

                        {/* City Dropdown */}
                        {!outsideBrazil && (
                        <Box mb="14px">
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                Cidade
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedCity ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={!selectedState || loadingCities}>
                                <NativeSelectField
                                    value={selectedCity}
                                    onChange={(e) => setSelectedCity(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">
                                        {!selectedState ? "Selecione um estado primeiro" : loadingCities ? "Carregando..." : "Selecione sua cidade"}
                                    </option>
                                    {cities.map((c) => (
                                        <option key={c.id} value={c.nome}>{c.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>
                        )}

                        {/* Interest Chips */}
                        <Box mb="20px">
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                Como deseja participar?
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mb="10px">
                                Selecione uma ou mais opções
                            </Text>
                            <Flex gap="10px" flexWrap="wrap">
                                {INTEREST_OPTIONS.map((opt) => (
                                    <Box
                                        key={opt.value}
                                        as="button"
                                        onClick={(e: React.MouseEvent) => { e.preventDefault(); toggleInterest(opt.value); }}
                                        px="16px"
                                        py="10px"
                                        borderRadius="full"
                                        bg={selectedInterests.includes(opt.value) ? "brand.secondary" : "bg.panel"}
                                        color={selectedInterests.includes(opt.value) ? "white" : "fg.muted"}
                                        border="1.5px solid"
                                        borderColor={selectedInterests.includes(opt.value) ? "brand.secondary" : "border.default"}
                                        fontWeight="600"
                                        fontSize="sm"
                                        cursor="pointer"
                                        transition="all 0.2s"
                                        _hover={{ borderColor: "brand.secondary" }}
                                    >
                                        {opt.label}
                                    </Box>
                                ))}
                            </Flex>
                        </Box>

                        <Flex gap="12px">
                            <Button
                                onClick={() => setStep(1)}
                                flex="1"
                                bg="bg.panel"
                                color="fg.default"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ bg: "bg.subtle" }}
                            >
                                Voltar
                            </Button>
                            <Button
                                onClick={onFinalSubmit}
                                flex="2"
                                bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
                                color="white"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="700"
                                opacity={!selectedRegion || (!outsideBrazil && (!selectedState || !selectedCity)) || (outsideBrazil && !outsideBrazilLocation.trim()) ? 0.6 : 1}
                                _hover={{ opacity: 0.9 }}
                                loading={loading}
                                disabled={!selectedRegion || (!outsideBrazil && (!selectedState || !selectedCity)) || (outsideBrazil && !outsideBrazilLocation.trim()) || loading}
                            >
                                {!loading && "Criar Conta"}
                            </Button>
                        </Flex>
                    </>
                )}

                {/* Login Link */}
                <Flex justify="center" mt="24px" gap="6px">
                    <Text fontSize="sm" color="fg.muted">
                        Já tem conta?
                    </Text>
                    <Link href="/login">
                        <Text fontSize="sm" fontWeight="700" color="brand.secondary">
                            Entrar
                        </Text>
                    </Link>
                </Flex>

                {/* Legal Links */}
                <Flex justify="center" mt="16px" gap="4px" wrap="wrap">
                    <Text fontSize="xs" color="fg.muted">
                        Ao criar uma conta, você concorda com nossos
                    </Text>
                </Flex>
                <Flex justify="center" gap="4px" wrap="wrap">
                    <Link href="/termos">
                        <Text fontSize="xs" color="brand.secondary" _hover={{ textDecoration: "underline" }}>
                            Termos de Uso
                        </Text>
                    </Link>
                    <Text fontSize="xs" color="fg.muted">e</Text>
                    <Link href="/privacidade">
                        <Text fontSize="xs" color="brand.secondary" _hover={{ textDecoration: "underline" }}>
                            Política de Privacidade
                        </Text>
                    </Link>
                </Flex>
            </MotionBox>
        </Box>
    );
}
