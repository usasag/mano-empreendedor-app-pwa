"use client";

import { useState } from "react";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { MdEmail, MdArrowBack, MdCheckCircle } from "react-icons/md";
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
            bg="linear-gradient(180deg, #1976D2 0%, #1565C0 40%, #F8F9FA 40.1%)"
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
                bg="white"
                borderRadius="24px"
                p="28px"
                boxShadow="0 8px 40px rgba(0,0,0,0.10)"
            >
                {sent ? (
                    <Flex direction="column" align="center" py="20px" textAlign="center">
                        <Icon as={MdCheckCircle} boxSize="56px" color="green.400" mb="16px" />
                        <Text fontSize="xl" fontWeight="700" color="gray.800" mb="8px">
                            Email enviado!
                        </Text>
                        <Text fontSize="sm" color="gray.500" lineHeight="1.6" mb="24px">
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
                                    bg="gray.50"
                                    borderRadius="14px"
                                    border="1.5px solid"
                                    borderColor={errors.email ? "red.400" : "gray.100"}
                                    px="14px"
                                    _focusWithin={{ borderColor: "brand.primary" }}
                                >
                                    <Icon as={MdEmail} boxSize="20px" color="gray.400" mr="10px" />
                                    <Input
                                        {...register("email")}
                                        type="email"
                                        placeholder="Seu email cadastrado"
                                        border="none"
                                        bg="transparent"
                                        py="14px"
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

                            <Button
                                type="submit"
                                w="100%"
                                bg="linear-gradient(135deg, #1976D2 0%, #2196F3 100%)"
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
