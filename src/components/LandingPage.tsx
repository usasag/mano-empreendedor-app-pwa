"use client";

import { Box, Flex, Text, Icon, Button, Image, SimpleGrid } from "@chakra-ui/react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    LuStore,
    LuBookOpen,
    LuUsers,
    LuHeart,
    LuCalendar,
    LuFileText,
    LuSparkles,
    LuCheck,
} from "react-icons/lu";
import { FcGoogle } from "react-icons/fc";
import { useAuthStore } from "@/features/auth/store";
import { toaster } from "@/components/ui/toaster";

const MotionBox = motion.create(Box);
const MotionFlex = motion.create(Flex);

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

const features = [
    {
        icon: LuStore,
        title: "Mercado Pró-Familia",
        description: "Venda seus produtos e serviços para a comunidade da sua região. Apoie empreendedores locais.",
    },
    {
        icon: LuBookOpen,
        title: "Cursos e Capacitação",
        description: "Aprenda com cursos gratuitos e de qualidade para desenvolver suas habilidades empreendedoras.",
    },
    {
        icon: LuUsers,
        title: "Mentoria",
        description: "Conecte-se com mentores experientes que podem guiar você em sua jornada empreendedora.",
    },
    {
        icon: LuCalendar,
        title: "Eventos",
        description: "Participe de workshops, encontros e eventos exclusivos da nossa comunidade.",
    },
    {
        icon: LuFileText,
        title: "Recursos",
        description: "Acesse materiais, modelos e ferramentas para impulsionar seu negócio.",
    },
    {
        icon: LuHeart,
        title: "Bazar do Desapego",
        description: "Venda e compre produtos usados diretamente com membros da comunidade.",
    },
];

const benefits = [
    "Comunidade unida e colaborativa",
    "Apoio para pequenos empreendedores da UDV",
    "Educação gratuita e de qualidade",
    "Conexão entre núcleos e regiões",
    "Plataforma 100% gratuita",
];

export function LandingPage() {
    const router = useRouter();
    const { signInWithGoogle, loading } = useAuthStore();

    const handleGoogleSignIn = async () => {
        try {
            const result = await signInWithGoogle();
            if (result.needsProfileCompletion) {
                router.push("/complete-profile");
            } else {
                router.push("/");
            }
        } catch {
            toaster.error({
                title: "Erro ao fazer login com Google",
                description: "Tente novamente mais tarde.",
            });
        }
    };

    return (
        <Box minH="100dvh" bg="bg.canvas">
            {/* Hero Section */}
            <Box
                position="relative"
                overflow="hidden"
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
            >
                <Box
                    position="absolute"
                    top="-100px"
                    right="-60px"
                    w="300px"
                    h="300px"
                    borderRadius="full"
                    bg="rgba(255,255,255,0.08)"
                />
                <Box
                    position="absolute"
                    bottom="-80px"
                    left="-40px"
                    w="200px"
                    h="200px"
                    borderRadius="full"
                    bg="rgba(255,255,255,0.05)"
                />

                <Box maxW="1200px" mx="auto" px={{ base: "20px", md: "40px" }} py={{ base: "60px", md: "100px" }}>
                    <Flex
                        direction={{ base: "column", lg: "row" }}
                        align="center"
                        gap={{ base: "40px", lg: "60px" }}
                    >
                        <MotionBox flex="1" color="white" textAlign={{ base: "center", lg: "left" }} {...fadeInUp}>
                            <Flex
                                align="center"
                                gap="12px"
                                mb="16px"
                                justify={{ base: "center", lg: "flex-start" }}
                            >
                                <Image
                                    src="/pro-familia-logo-light.png"
                                    alt="Mercado Pró-Familia"
                                    h="48px"
                                    objectFit="contain"
                                    _dark={{ display: "none" }}
                                />
                                <Image
                                    src="/pro-familia-logo-dark.png"
                                    alt="Mercado Pró-Familia"
                                    h="48px"
                                    objectFit="contain"
                                    display="none"
                                    _dark={{ display: "block" }}
                                />
                            </Flex>
                            <Text
                                as="h1"
                                fontSize={{ base: "3xl", md: "5xl" }}
                                fontWeight="900"
                                lineHeight="1.1"
                                mb="16px"
                            >
                                Mercado Pró-Familia
                            </Text>
                            <Text
                                fontSize={{ base: "lg", md: "xl" }}
                                fontWeight="400"
                                opacity={0.9}
                                mb="24px"
                                maxW="500px"
                                mx={{ base: "auto", lg: 0 }}
                            >
                                Conectando empreendedores e educadores da nossa comunidade. Uma plataforma para
                                crescermos juntos.
                            </Text>

                            <Flex
                                gap="12px"
                                flexWrap="wrap"
                                justify={{ base: "center", lg: "flex-start" }}
                            >
                                <Link href="/register">
                                    <Button
                                        size="lg"
                                        bg="white"
                                        color="brand.primary"
                                        fontWeight="700"
                                        px="32px"
                                        borderRadius="14px"
                                        _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
                                    >
                                        Criar conta
                                    </Button>
                                </Link>
                                <Link href="/login">
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        color="white"
                                        borderColor="white"
                                        fontWeight="700"
                                        px="32px"
                                        borderRadius="14px"
                                        _hover={{ bg: "whiteAlpha.200" }}
                                    >
                                        Entrar
                                    </Button>
                                </Link>
                            </Flex>

                            <Flex
                                mt="24px"
                                gap="12px"
                                align="center"
                                justify={{ base: "center", lg: "flex-start" }}
                            >
                                <Text fontSize="sm" color="whiteAlpha.800">
                                    ou continue com
                                </Text>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleGoogleSignIn}
                                    loading={loading}
                                    bg="white"
                                    _hover={{ bg: "whiteAlpha.800" }}
                                    p="8px"
                                >
                                    <Icon as={FcGoogle} boxSize="24px" />
                                </Button>
                            </Flex>
                        </MotionBox>

                        <MotionBox
                            flex="1"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 }}
                            display={{ base: "none", lg: "block" }}
                        >
                            <Image
                                src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=600&h=400&fit=crop"
                                alt="Família feliz"
                                borderRadius="24px"
                                boxShadow="2xl"
                                objectFit="cover"
                                w="100%"
                                maxH="400px"
                            />
                        </MotionBox>
                    </Flex>
                </Box>
            </Box>

            {/* Stats Section */}
            <Box bg="bg.surface" py={{ base: "40px", md: "60px" }}>
                <Box maxW="1200px" mx="auto" px={{ base: "20px", md: "40px" }}>
                    <SimpleGrid columns={{ base: 2, md: 4 }} gap="24px">
                        {[
                            { value: "500+", label: "Empreendedores" },
                            { value: "50+", label: "Cursos" },
                            { value: "15", label: "Regiões" },
                            { value: "100%", label: "Gratuito" },
                        ].map((stat, i) => (
                            <MotionBox
                                key={stat.label}
                                {...fadeInUp}
                                transition={{ delay: 0.1 + i * 0.1 }}
                                textAlign="center"
                            >
                                <Text fontSize={{ base: "3xl", md: "4xl" }} fontWeight="900" color="brand.primary">
                                    {stat.value}
                                </Text>
                                <Text fontSize="sm" color="fg.muted" fontWeight="500">
                                    {stat.label}
                                </Text>
                            </MotionBox>
                        ))}
                    </SimpleGrid>
                </Box>
            </Box>

            {/* Features Section */}
            <Box py={{ base: "60px", md: "100px" }}>
                <Box maxW="1200px" mx="auto" px={{ base: "20px", md: "40px" }}>
                    <MotionBox textAlign="center" mb="48px" {...fadeInUp}>
                        <Flex align="center" justify="center" gap="8px" mb="12px">
                            <Icon as={LuSparkles} boxSize="24px" color="brand.primary" />
                            <Text as="h2" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="900" color="fg.default">
                                Tudo para você crescer
                            </Text>
                        </Flex>
                        <Text fontSize="md" color="fg.muted" maxW="600px" mx="auto">
                            Uma plataforma completa para apoiar empreendedores da nossa comunidade
                        </Text>
                    </MotionBox>

                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="20px">
                        {features.map((feature, i) => (
                            <MotionBox
                                key={feature.title}
                                {...fadeInUp}
                                transition={{ delay: 0.1 + i * 0.08 }}
                                bg="bg.surface"
                                borderRadius="20px"
                                p="24px"
                                boxShadow="card"
                                _hover={{ boxShadow: "elevated", transform: "translateY(-4px)" }}
                                transitionProperty="transform, box-shadow"
                                transitionDuration="0.2s"
                            >
                                <Flex
                                    w="52px"
                                    h="52px"
                                    borderRadius="16px"
                                    bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                                    align="center"
                                    justify="center"
                                    mb="16px"
                                >
                                    <Icon as={feature.icon} boxSize="26px" color="white" />
                                </Flex>
                                <Text fontWeight="700" fontSize="lg" color="fg.default" mb="8px">
                                    {feature.title}
                                </Text>
                                <Text fontSize="sm" color="fg.muted" lineHeight="1.5">
                                    {feature.description}
                                </Text>
                            </MotionBox>
                        ))}
                    </SimpleGrid>
                </Box>
            </Box>

            {/* Image Section */}
            <Box bg="bg.surface" py={{ base: "60px", md: "100px" }}>
                <Box maxW="1200px" mx="auto" px={{ base: "20px", md: "40px" }}>
                    <Flex
                        direction={{ base: "column", lg: "row" }}
                        align="center"
                        gap={{ base: "40px", lg: "60px" }}
                    >
                        <MotionBox
                            flex="1"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <Image
                                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&h=400&fit=crop"
                                alt="Pessoas colaborando"
                                borderRadius="24px"
                                boxShadow="card"
                                objectFit="cover"
                                w="100%"
                            />
                        </MotionBox>

                        <MotionBox flex="1" {...fadeInUp}>
                            <Text
                                as="h2"
                                fontSize={{ base: "2xl", md: "3xl" }}
                                fontWeight="900"
                                color="fg.default"
                                mb="16px"
                            >
                                Feito pela comunidade, para a comunidade
                            </Text>
                            <Text fontSize="md" color="fg.muted" mb="24px" lineHeight="1.6">
                                O Mercado Pró-Familia nasceu do desejo de fortalecer os laços entre membros da nossa
                                comunidade, criando oportunidades de crescimento econômico e pessoal para todos.
                            </Text>

                            <Flex direction="column" gap="12px">
                                {benefits.map((benefit, i) => (
                                    <MotionFlex
                                        key={benefit}
                                        align="center"
                                        gap="12px"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.3 + i * 0.1 }}
                                    >
                                        <Flex
                                            w="24px"
                                            h="24px"
                                            borderRadius="full"
                                            bg="brand.primary"
                                            align="center"
                                            justify="center"
                                        >
                                            <Icon as={LuCheck} boxSize="14px" color="white" />
                                        </Flex>
                                        <Text fontSize="sm" color="fg.default" fontWeight="500">
                                            {benefit}
                                        </Text>
                                    </MotionFlex>
                                ))}
                            </Flex>
                        </MotionBox>
                    </Flex>
                </Box>
            </Box>

            {/* CTA Section */}
            <Box py={{ base: "60px", md: "100px" }}>
                <Box maxW="800px" mx="auto" px={{ base: "20px", md: "40px" }}>
                    <MotionBox
                        {...fadeInUp}
                        bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                        borderRadius="28px"
                        p={{ base: "32px", md: "48px" }}
                        textAlign="center"
                        color="white"
                        position="relative"
                        overflow="hidden"
                    >
                        <Box
                            position="absolute"
                            top="-40px"
                            right="-40px"
                            w="150px"
                            h="150px"
                            borderRadius="full"
                            bg="rgba(255,255,255,0.1)"
                        />
                        <Text
                            as="h2"
                            fontSize={{ base: "2xl", md: "3xl" }}
                            fontWeight="900"
                            mb="12px"
                            position="relative"
                        >
                            Pronto para começar?
                        </Text>
                        <Text fontSize="md" opacity={0.9} mb="28px" maxW="500px" mx="auto" position="relative">
                            Junte-se a centenas de empreendedores da nossa comunidade e comece a crescer hoje mesmo.
                        </Text>
                        <Flex gap="12px" justify="center" flexWrap="wrap" position="relative">
                            <Link href="/register">
                                <Button
                                    size="lg"
                                    bg="white"
                                    color="brand.primary"
                                    fontWeight="700"
                                    px="32px"
                                    borderRadius="14px"
                                    _hover={{ transform: "translateY(-2px)" }}
                                >
                                    Criar conta grátis
                                </Button>
                            </Link>
                            <Button
                                size="lg"
                                variant="outline"
                                color="white"
                                borderColor="white"
                                fontWeight="700"
                                px="32px"
                                borderRadius="14px"
                                onClick={handleGoogleSignIn}
                                loading={loading}
                                _hover={{ bg: "whiteAlpha.200" }}
                            >
                                <Icon as={FcGoogle} boxSize="20px" mr="8px" />
                                Continuar com Google
                            </Button>
                        </Flex>
                    </MotionBox>
                </Box>
            </Box>

            {/* Footer */}
            <Box bg="bg.surface" py="24px" borderTop="1px solid" borderColor="border.default">
                <Box maxW="1200px" mx="auto" px={{ base: "20px", md: "40px" }}>
                    <Flex
                        direction={{ base: "column", md: "row" }}
                        align="center"
                        justify="space-between"
                        gap="16px"
                    >
                        <Flex align="center" gap="12px">
                            <Image
                                src="/pro-familia-logo-light.png"
                                alt="Mercado Pró-Familia"
                                h="32px"
                                objectFit="contain"
                                _dark={{ display: "none" }}
                            />
                            <Image
                                src="/pro-familia-logo-dark.png"
                                alt="Mercado Pró-Familia"
                                h="32px"
                                objectFit="contain"
                                display="none"
                                _dark={{ display: "block" }}
                            />
                            <Text fontWeight="700" color="fg.default">
                                Mercado Pró-Familia
                            </Text>
                        </Flex>
                        <Text fontSize="sm" color="fg.muted">
                            © {new Date().getFullYear()} Mercado Pró-Familia. Todos os direitos reservados.
                        </Text>
                    </Flex>
                </Box>
            </Box>
        </Box>
    );
}
