"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
    LuUser,
    LuPhone,
    LuMapPin,
    LuSparkles,
    LuCheck,
} from "react-icons/lu";
import { FcGoogle } from "react-icons/fc";
import { useAuthStore, type CompleteProfileData } from "@/features/auth/store";
import type { BrazilRegion } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { REGIONS, REGION_DETAILS } from "@/lib/constants";

const MotionBox = motion.create(Box);

const profileSchema = z.object({
    displayName: z.string().min(3, "Mínimo 3 caracteres"),
    phone: z.string().min(10, "Telefone inválido (mín. 10 dígitos)").max(15, "Telefone inválido"),
    nucleo_local: z.string().min(1, "Informe o nome do seu Núcleo"),
});

type ProfileForm = z.infer<typeof profileSchema>;

const regions: { value: BrazilRegion; label: string; emoji: string }[] = REGIONS.map(
    (region) => ({
        value: region,
        label: REGION_DETAILS[region].label,
        emoji: REGION_DETAILS[region].emoji,
    })
);

export default function CompleteProfilePage() {
    const router = useRouter();
    const { user, profile, completeProfile, loading, initialized } = useAuthStore();
    const [selectedRegion, setSelectedRegion] = useState<BrazilRegion | null>(null);
    const [step, setStep] = useState(1);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ProfileForm>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            displayName: profile?.displayName || user?.displayName || "",
            phone: "",
            nucleo_local: "",
        },
    });

    // Redirect if not logged in
    useEffect(() => {
        if (initialized && !user) {
            router.replace("/login");
        }
    }, [initialized, user, router]);

    // Redirect if profile is already complete
    useEffect(() => {
        if (initialized && profile?.profileComplete) {
            router.replace("/");
        }
    }, [initialized, profile, router]);

    const onStep1Submit = (data: ProfileForm) => {
        // Store form data and move to region selection
        setStep(2);
    };

    const onFinalSubmit = async (formData: ProfileForm) => {
        if (!selectedRegion) return;

        const data: CompleteProfileData = {
            displayName: formData.displayName,
            phone: formData.phone,
            region: selectedRegion,
            nucleo_local: formData.nucleo_local,
        };

        try {
            await completeProfile(data);
            toaster.success({
                title: "Perfil completo!",
                description: "Bem-vindo(a) à Casa da União!",
            });
            router.push("/");
        } catch {
            toaster.error({
                title: "Erro ao salvar perfil",
                description: "Tente novamente.",
            });
        }
    };

    const authProviderLabel = profile?.authProvider === "google" ? "Google" : "conta externa";

    return (
        <Box
            minH="100dvh"
            bg="linear-gradient(180deg, #8B5CF6 0%, #7C3AED 45%, var(--chakra-colors-bg-canvas) 45.1%)"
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
                textAlign="center"
            >
                <Flex justify="center" mb="12px">
                    <Flex
                        w="56px"
                        h="56px"
                        borderRadius="18px"
                        bg="rgba(255,255,255,0.2)"
                        align="center"
                        justify="center"
                        border="2px solid rgba(255,255,255,0.3)"
                        overflow="hidden"
                    >
                        {user?.photoURL ? (
                            <img
                                src={user.photoURL}
                                alt="Foto de perfil"
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    borderRadius: "16px",
                                    objectFit: "cover",
                                }}
                            />
                        ) : (
                            <Icon as={LuUser} boxSize="28px" opacity={0.9} />
                        )}
                    </Flex>
                </Flex>

                <Text fontSize="2xl" fontWeight="900" mb="4px">
                    Quase lá!
                </Text>
                <Text fontSize="sm" opacity={0.85}>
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
                {/* Friendly Google sign-in recognition */}
                <MotionBox
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 }}
                    bg="linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(59,130,246,0.08) 100%)"
                    borderRadius="16px"
                    p="16px"
                    mb="24px"
                    border="1px solid"
                    borderColor="rgba(139,92,246,0.15)"
                >
                    <Flex align="center" gap="10px" mb="8px">
                        <Icon as={FcGoogle} boxSize="22px" />
                        <Icon as={LuSparkles} boxSize="16px" color="#8B5CF6" />
                    </Flex>
                    <Text fontSize="sm" fontWeight="700" color="fg.default" mb="4px">
                        Login via {authProviderLabel} realizado com sucesso!
                    </Text>
                    <Text fontSize="xs" color="fg.muted" lineHeight="1.5">
                        Para que você aproveite tudo que a Casa da União oferece,
                        precisamos de mais algumas informações sobre você.
                    </Text>
                </MotionBox>

                {step === 1 ? (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="fg.default" mb="4px">
                            Complete seu perfil
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mb="20px">
                            Seus dados para a comunidade
                        </Text>

                        <form onSubmit={handleSubmit(onStep1Submit)}>
                            <Flex direction="column" gap="14px">
                                {/* Full Name */}
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="6px" ml="2px">
                                        Nome completo
                                    </Text>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.displayName ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "#8B5CF6" }}
                                    >
                                        <Icon as={LuUser} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("displayName")}
                                            placeholder="Seu nome completo"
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

                                {/* Phone */}
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="6px" ml="2px">
                                        Telefone
                                    </Text>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.phone ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "#8B5CF6" }}
                                    >
                                        <Icon as={LuPhone} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("phone")}
                                            type="tel"
                                            placeholder="(11) 99999-8888"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    <Text fontSize="xs" color="fg.muted" mt="4px" ml="4px">
                                        Nao sera verificado agora
                                    </Text>
                                    {errors.phone && (
                                        <Text fontSize="xs" color="error" mt="2px" ml="4px">
                                            {errors.phone.message}
                                        </Text>
                                    )}
                                </Box>

                                {/* Nucleo */}
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="6px" ml="2px">
                                        Núcleo
                                    </Text>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={errors.nucleo_local ? "error" : "border.default"}
                                        px="14px"
                                        _focusWithin={{ borderColor: "#8B5CF6" }}
                                    >
                                        <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            {...register("nucleo_local")}
                                            placeholder="Nome do seu Núcleo"
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                    {errors.nucleo_local && (
                                        <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                            {errors.nucleo_local.message}
                                        </Text>
                                    )}
                                </Box>

                                <Button
                                    type="submit"
                                    w="100%"
                                    bg="linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)"
                                    color="white"
                                    py="15px"
                                    borderRadius="14px"
                                    fontWeight="700"
                                    fontSize="md"
                                    mt="8px"
                                    _hover={{ opacity: 0.9, transform: "translateY(-1px)" }}
                                    _active={{ transform: "translateY(0)" }}
                                >
                                    <Flex justify="center" align="center" gap="8px">
                                        <Text>Próximo</Text>
                                        <Icon as={LuCheck} boxSize="20px" />
                                    </Flex>
                                </Button>
                            </Flex>
                        </form>
                    </>
                ) : (
                    <>
                        <Text fontSize="lg" fontWeight="700" color="fg.default" mb="4px">
                            Sua Região
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mb="20px">
                            Selecione a região onde você está
                        </Text>

                        <Flex direction="column" gap="10px" mb="20px">
                            {regions.map((r) => (
                                <Box
                                    key={r.value}
                                    as="button"
                                    onClick={() => setSelectedRegion(r.value)}
                                    bg="bg.panel"
                                    border="1.5px solid"
                                    borderColor={selectedRegion === r.value ? "#8B5CF6" : "border.default"}
                                    borderRadius="14px"
                                    py="14px"
                                    px="16px"
                                    cursor="pointer"
                                    transition="all 0.2s"
                                    textAlign="left"
                                    _hover={{ borderColor: "#8B5CF6" }}
                                    color="fg.default"
                                >
                                    <Flex align="center" gap="12px">
                                        <Text fontSize="xl">{r.emoji}</Text>
                                        <Text
                                            fontWeight={selectedRegion === r.value ? "700" : "500"}
                                            color={selectedRegion === r.value ? "#7C3AED" : "fg.muted"}
                                            fontSize="md"
                                        >
                                            {r.label}
                                        </Text>
                                        {selectedRegion === r.value && (
                                            <Icon as={LuCheck} boxSize="18px" color="#8B5CF6" ml="auto" />
                                        )}
                                    </Flex>
                                </Box>
                            ))}
                        </Flex>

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
                                onClick={handleSubmit(onFinalSubmit)}
                                flex="2"
                                bg="linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)"
                                color="white"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="700"
                                opacity={!selectedRegion ? 0.6 : 1}
                                _hover={{ opacity: 0.9 }}
                                loading={loading}
                                disabled={!selectedRegion || loading}
                            >
                                {!loading && "Finalizar"}
                            </Button>
                        </Flex>
                    </>
                )}
            </MotionBox>
        </Box>
    );
}
