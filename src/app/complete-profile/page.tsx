"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { LuUser, LuPhone, LuMapPin, LuArrowRight } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import type { UDVRegion, UserInterest } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { REGIONS, NUCLEOS, INTEREST_OPTIONS } from "@/lib/constants";

const MotionBox = motion.create(Box);

const profileSchema = z.object({
    displayName: z.string().min(3, "Mínimo 3 caracteres"),
    phone: z.string().min(10, "Telefone inválido (mín. 10 dígitos)").max(15, "Telefone inválido"),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function CompleteProfilePage() {
    const router = useRouter();
    const { user, profile, completeProfile, loading } = useAuthStore();
    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [nucleo, setNucleo] = useState("");
    const [selectedInterests, setSelectedInterests] = useState<UserInterest[]>([]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ProfileForm>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            displayName: profile?.displayName || user?.displayName || "",
            phone: profile?.phone || "",
        },
    });

    const toggleInterest = (interest: UserInterest) => {
        setSelectedInterests((prev) =>
            prev.includes(interest)
                ? prev.filter((i) => i !== interest)
                : [...prev, interest]
        );
    };

    const onSubmit = async (data: ProfileForm) => {
        if (!selectedRegion) {
            toaster.error({ title: "Selecione uma região" });
            return;
        }

        try {
            await completeProfile({
                displayName: data.displayName,
                phone: data.phone,
                region: selectedRegion,
                nucleo_local: nucleo,
                interests: selectedInterests,
            });
            if (selectedInterests.includes("vendedor")) {
                toaster.success({
                    title: "Perfil completo!",
                    description: "Vamos cadastrar sua loja.",
                });
                router.push("/my-store");
            } else {
                toaster.success({ title: "Perfil completo!" });
                router.push("/");
            }
        } catch {
            toaster.error({
                title: "Erro ao completar perfil",
                description: "Tente novamente.",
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
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                px="24px"
                pt="48px"
                pb="36px"
                color="white"
            >
                <Text fontSize="2xl" fontWeight="900">
                    Completar Perfil
                </Text>
                <Text fontSize="sm" opacity={0.8} mt="4px">
                    Precisamos de algumas informações para continuar
                </Text>
            </MotionBox>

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
                <form onSubmit={handleSubmit(onSubmit)}>
                    <Flex direction="column" gap="14px">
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

                        {/* Region Dropdown */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px" mt="8px">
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
                                <select
                                    value={selectedRegion}
                                    onChange={(e) => setSelectedRegion(e.target.value as UDVRegion)}
                                    style={{
                                        width: "100%",
                                        padding: "13px 0",
                                        border: "none",
                                        outline: "none",
                                        background: "transparent",
                                        fontSize: "14px",
                                        color: "inherit",
                                    }}
                                >
                                    <option value="">Selecione sua região</option>
                                    {REGIONS.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </select>
                            </Flex>
                        </Box>

                        {/* Núcleo Dropdown */}
                        <Box>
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
                                <select
                                    value={nucleo}
                                    onChange={(e) => setNucleo(e.target.value)}
                                    style={{
                                        width: "100%",
                                        padding: "13px 0",
                                        border: "none",
                                        outline: "none",
                                        background: "transparent",
                                        fontSize: "14px",
                                        color: "inherit",
                                    }}
                                >
                                    <option value="">Selecione seu núcleo</option>
                                    {NUCLEOS.map((n) => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </select>
                            </Flex>
                        </Box>

                        {/* Interest Chips */}
                        <Box>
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
                            opacity={!selectedRegion ? 0.6 : 1}
                            _hover={{ opacity: 0.9 }}
                            loading={loading}
                            disabled={!selectedRegion || loading}
                        >
                            {!loading && (
                                <Flex justify="center" align="center" gap="8px">
                                    <Text>Concluir</Text>
                                    <Icon as={LuArrowRight} boxSize="20px" />
                                </Flex>
                            )}
                        </Button>
                    </Flex>
                </form>
            </MotionBox>
        </Box>
    );
}
