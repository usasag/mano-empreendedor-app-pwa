"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { LuMail, LuLock, LuEye, LuEyeOff } from "react-icons/lu";
import { FcGoogle } from "react-icons/fc";
import { useAuthStore } from "@/features/auth/store";
import { toaster } from "@/components/ui/toaster";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LanguageToggle } from "@/components/layout/LanguageToggle";
import { ColorModeButton } from "@/components/ui/color-mode";

const MotionBox = motion.create(Box);

type LoginForm = {
    email: string;
    password: string;
};

export default function LoginPage() {
    const router = useRouter();
    const { signIn, signInWithGoogle, loading } = useAuthStore();
    const [showPassword, setShowPassword] = useState(false);
    const { t } = useLanguage();

    const getSafeNext = () => {
        if (typeof window === "undefined") return "/";
        const params = new URLSearchParams(window.location.search);
        const next = params.get("next") || "/";
        return next.startsWith("/") ? next : "/";
    };

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginForm>({
        resolver: zodResolver(
            z.object({
                email: z.string().email(t("login.invalidEmail")),
                password: z.string().min(6, t("login.minPassword")),
            })
        ),
    });

    const onSubmit = async (data: LoginForm) => {
        try {
            await signIn(data.email, data.password);
            const profile = useAuthStore.getState().profile;
            if (profile && !profile.profileComplete) {
                router.push("/complete-profile");
            } else {
                router.push(getSafeNext());
            }
        } catch {
            toaster.error({
                title: t("login.errorTitle"),
                description: t("login.errorDescription"),
            });
        }
    };

    const handleGoogleSignIn = async () => {
        try {
            const result = await signInWithGoogle();
            if (result.needsProfileCompletion) {
                router.push("/complete-profile");
            } else {
                router.push(getSafeNext());
            }
        } catch {
            toaster.error({
                title: t("login.googleErrorTitle"),
                description: t("login.googleErrorDescription"),
            });
        }
    };

    return (
        <Box
            minH="100dvh"
            bg="linear-gradient(180deg, #3B82F6 0%, #2563EB 45%, var(--chakra-colors-bg-canvas) 45.1%)"
            _light={{ bg: "linear-gradient(180deg, #3B82F6 0%, #2563EB 45%, var(--chakra-colors-gray-100) 45.1%)" }}
            _dark={{ bg: "linear-gradient(180deg, #3B82F6 0%, #2563EB 45%, var(--chakra-colors-bg-canvas) 45.1%)" }}
            display="flex"
            flexDirection="column"
        >
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                px="24px"
                pt="60px"
                pb="40px"
                color="white"
                textAlign="center"
            >
                <Flex justify="flex-end" mb="10px" gap="8px">
                    <LanguageToggle />
                    <ColorModeButton size="md" />
                </Flex>
                <Text fontSize="3xl" fontWeight="900" mb="4px">
                    {t("common.appName")}
                </Text>
                <Text fontSize="sm" opacity={0.8}>
                    {t("login.subtitle")}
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
                flex="1"
                mb="40px"
            >
                <Text fontSize="xl" fontWeight="800" color="fg.default" mb="4px">
                    {t("login.title")}
                </Text>
                <Text fontSize="sm" color="fg.muted" mb="24px">
                    {t("login.description")}
                </Text>

                <form onSubmit={handleSubmit(onSubmit)}>
                    <Flex direction="column" gap="16px">
                        {/* Email */}
                        <Box>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={errors.email ? "error" : "border.default"}
                                px="14px"
                                transition="border-color 0.2s"
                                _focusWithin={{ borderColor: "brand.primary" }}
                            >
                                <Icon as={LuMail} boxSize="20px" color="fg.muted" mr="10px" />
                                <Input
                                    {...register("email")}
                                    type="email"
                                    placeholder={t("login.emailPlaceholder")}
                                    border="none"
                                    bg="transparent"
                                    py="14px"
                                    px="0"
                                    fontSize="md"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    _placeholder={{ color: "fg.muted" }}
                                    color="fg.default"
                                    minH="44px"
                                />
                            </Flex>
                            {errors.email && (
                                <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                    {errors.email.message}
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
                                transition="border-color 0.2s"
                                _focusWithin={{ borderColor: "brand.primary" }}
                            >
                                <Icon as={LuLock} boxSize="20px" color="fg.muted" mr="10px" />
                                <Input
                                    {...register("password")}
                                    type={showPassword ? "text" : "password"}
                                    placeholder={t("login.passwordPlaceholder")}
                                    border="none"
                                    bg="transparent"
                                    py="14px"
                                    px="0"
                                    fontSize="md"
                                    flex="1"
                                    minH="44px"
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
                                    minW="44px"
                                    minH="44px"
                                    aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                                    title={showPassword ? t("login.hidePassword") : t("login.showPassword")}
                                >
                                    <Icon
                                        as={showPassword ? LuEyeOff : LuEye}
                                        boxSize="20px"
                                        color="fg.muted"
                                    />
                                </Button>
                            </Flex>
                            {errors.password && (
                                <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                    {errors.password.message}
                                </Text>
                            )}
                        </Box>

                        {/* Forgot Password */}
                        <Flex justify="flex-end">
                            {/* Padding, not just text: as a bare <Text> this was a 21px-tall
                                tap target — one of the two links every new user needs most. */}
                            <Link href="/recovery">
                                <Text
                                    fontSize="sm"
                                    fontWeight="600"
                                    color="brand.primary"
                                    py="12px"
                                    px="8px"
                                    _hover={{ textDecoration: "underline" }}
                                >
                                    {t("login.forgotPassword")}
                                </Text>
                            </Link>
                        </Flex>

                        {/* Submit */}
                        <Button
                            type="submit"
                            w="100%"
                            bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                            color="white"
                            py="15px"
                            minH="48px"
                            borderRadius="14px"
                            fontWeight="700"
                            fontSize="md"
                            transition="all 0.2s"
                            _hover={{ opacity: 0.9, transform: "translateY(-1px)" }}
                            _active={{ transform: "translateY(0)" }}
                            loading={loading}
                        >
                            {!loading && t("login.submit")}
                        </Button>

                        {/* Divider */}
                        <Flex align="center" gap="12px" my="4px">
                            <Box flex="1" h="1px" bg="border.default" />
                            <Text fontSize="xs" color="fg.muted" fontWeight="500">
                                {t("common.orContinueWith")}
                            </Text>
                            <Box flex="1" h="1px" bg="border.default" />
                        </Flex>

                        {/* Google */}
                        <Button
                            type="button"
                            onClick={handleGoogleSignIn}
                            w="100%"
                            bg="bg.surface"
                            border="1.5px solid"
                            borderColor="border.default"
                            py="13px"
                            minH="48px"
                            borderRadius="14px"
                            cursor="pointer"
                            transition="all 0.2s"
                            _hover={{ bg: "bg.panel", borderColor: "fg.muted" }}
                        >
                            <Flex justify="center" align="center" gap="10px">
                                <Icon as={FcGoogle} boxSize="22px" />
                                <Text fontWeight="600" fontSize="sm" color="fg.default">
                                    Google
                                </Text>
                            </Flex>
                        </Button>
                    </Flex>
                </form>

                {/* Register Link */}
                <Flex justify="center" align="center" mt="24px" gap="6px">
                    <Text fontSize="sm" color="fg.muted">
                        {t("login.noAccount")}
                    </Text>
                    <Link href="/register">
                        <Text fontSize="sm" fontWeight="700" color="brand.primary" py="12px" px="8px">
                            {t("login.createAccount")}
                        </Text>
                    </Link>
                </Flex>

                {/* Legal Links */}
                <Flex justify="center" align="center" mt="16px" gap="4px" wrap="wrap">
                    <Link href="/termos">
                        <Text fontSize="xs" color="fg.muted" py="12px" px="6px" _hover={{ color: "brand.primary" }}>
                            {t("login.terms")}
                        </Text>
                    </Link>
                    <Text fontSize="xs" color="fg.muted">•</Text>
                    <Link href="/privacidade">
                        <Text fontSize="xs" color="fg.muted" py="12px" px="6px" _hover={{ color: "brand.primary" }}>
                            {t("login.privacy")}
                        </Text>
                    </Link>
                    <Text fontSize="xs" color="fg.muted">•</Text>
                    <Link href="/faq">
                        <Text fontSize="xs" color="fg.muted" py="12px" px="6px" _hover={{ color: "brand.primary" }}>
                            FAQ
                        </Text>
                    </Link>
                </Flex>
            </MotionBox>
        </Box>
    );
}
