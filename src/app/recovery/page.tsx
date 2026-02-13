"use client";

import { useState } from "react";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { LuMail, LuArrowLeft, LuCheckCircle } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { toaster, Toaster } from "@/components/ui/toaster";

const MotionBox = motion.create(Box);

const recoverySchema = z.object({
    email: z.string().email("Email inválido"),
});

type RecoveryForm = z.infer<typeof recoverySchema>;

export default function RecoveryPage() {
    const { resetPassword, loading } = useAuthStore();
    const [sent, setSent] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RecoveryForm>({
        resolver: zodResolver(recoverySchema),
    });

    const onSubmit = async (data: RecoveryForm) => {
        try {
            await resetPassword(data.email);
            setSent(true);
        } catch {
            toaster.error({
                title: "Erro ao enviar email",
                description: "Verifique o email e tente novamente.",
            });
        }
    };

    return (
        <Box
            minH="100dvh"
            bg="linear-gradient(180deg, #3B82F6 0%, #2563EB 40%, var(--chakra-colors-bg-canvas) 40.1%)"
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
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            Voltar para login
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="2xl" fontWeight="900">
                    Recuperar Senha
                </Text>
                <Text fontSize="sm" opacity={0.8} mt="4px">
                    Enviaremos um link para redefinir sua senha
                </Text>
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
            >
                {sent ? (
                    <Flex direction="column" align="center" py="20px" textAlign="center">
                        <Icon as={LuCheckCircle} boxSize="56px" color="success" mb="16px" />
                        <Text fontSize="xl" fontWeight="700" color="fg.default" mb="8px">
                            Email enviado!
                        </Text>
                        <Text fontSize="sm" color="fg.muted" lineHeight="1.6" mb="24px">
                            Verifique sua caixa de entrada e siga as instruções para redefinir
                            sua senha.
                        </Text>
                        <Link href="/login">
                            <Box
                                bg="brand.primary"
                                color="white"
                                px="32px"
                                py="13px"
                                borderRadius="14px"
                                fontWeight="700"
                                fontSize="sm"
                                cursor="pointer"
                                _hover={{ opacity: 0.9 }}
                            >
                                Voltar para login
                            </Box>
                        </Link>
                    </Flex>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)}>
                        <Flex direction="column" gap="16px">
                            <Box>
                                <Flex
                                    align="center"
                                    bg="bg.panel"
                                    borderRadius="14px"
                                    border="1.5px solid"
                                    borderColor={errors.email ? "error" : "border.default"}
                                    px="14px"
                                    _focusWithin={{ borderColor: "brand.primary" }}
                                >
                                    <Icon as={LuMail} boxSize="20px" color="fg.muted" mr="10px" />
                                    <Input
                                        {...register("email")}
                                        type="email"
                                        placeholder="Seu email cadastrado"
                                        border="none"
                                        bg="transparent"
                                        py="14px"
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

                            <Button
                                type="submit"
                                w="100%"
                                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                                color="white"
                                py="15px"
                                borderRadius="14px"
                                fontWeight="700"
                                fontSize="md"
                                _hover={{ opacity: 0.9 }}
                                loading={loading}
                            >
                                {!loading && "Enviar link de recuperação"}
                            </Button>
                        </Flex>
                    </form>
                )}
            </MotionBox>
        </Box>
    );
}
