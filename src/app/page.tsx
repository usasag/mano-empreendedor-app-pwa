"use client";

import { Box, Flex, Text, Icon, SimpleGrid } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
  LuStore,
  LuBookOpen,
  LuTrendingUp,
  LuUsers,
  LuArrowRight,
  LuStar,
} from "react-icons/lu";
import Link from "next/link";

const MotionBox = motion.create(Box);
const MotionFlex = motion.create(Flex);

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const stats = [
  { label: "Membros", value: "25.000+", icon: LuUsers },
  { label: "Lojas ativas", value: "350+", icon: LuStore },
  { label: "Cursos", value: "120+", icon: LuBookOpen },
  { label: "Avaliação média", value: "4.8", icon: LuStar },
];

const quickActions = [
  {
    label: "Marketplace",
    desc: "Explore lojas e produtos da sua região",
    icon: LuStore,
    href: "/marketplace",
    gradient: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)", // Updated to new brand colors
  },
  {
    label: "Aprender",
    desc: "Cursos e capacitação para empreendedores",
    icon: LuBookOpen,
    href: "/learn",
    gradient: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)", // Updated to new brand colors
  },
];

export default function HomePage() {
  return (
    <Box as="main" aria-label="Página inicial">
      {/* Hero Section */}
      <MotionBox
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)" // Updated gradient
        color="white"
        px={{ base: "20px", md: "40px" }}
        pt={{ base: "40px", md: "60px" }}
        pb={{ base: "48px", md: "60px" }}
        borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
        position="relative"
        overflow="hidden"
      >
        {/* Decorative circles */}
        <Box
          position="absolute"
          top="-60px"
          right="-40px"
          w="200px"
          h="200px"
          borderRadius="full"
          bg="rgba(255,255,255,0.06)"
        />
        <Box
          position="absolute"
          bottom="-30px"
          left="-20px"
          w="120px"
          h="120px"
          borderRadius="full"
          bg="rgba(255,255,255,0.04)"
        />

        <MotionBox {...fadeInUp} transition={{ delay: 0.1 }}>
          <Text
            fontSize={{ base: "sm", md: "md" }}
            fontWeight="500"
            opacity={0.85}
            mb="8px"
          >
            ✨ Bem-vindo à
          </Text>
          <Text
            as="h1"
            fontSize={{ base: "3xl", md: "4xl" }}
            fontWeight="900"
            lineHeight="1.1"
            mb="12px"
          >
            Casa da União
          </Text>
          <Text
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="400"
            opacity={0.85}
            maxW="480px"
            lineHeight="1.5"
          >
            Conectando empreendedores e educadores da nossa comunidade em todo o
            Brasil.
          </Text>
        </MotionBox>
      </MotionBox>

      {/* Quick Actions */}
      <Box px={{ base: "16px", md: "40px" }} mt="-24px" position="relative" zIndex={1}>
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap="14px">
          {quickActions.map((action, i) => (
            <Link key={action.href} href={action.href}>
              <MotionFlex
                {...fadeInUp}
                transition={{ delay: 0.2 + i * 0.1 }}
                bg="bg.surface"
                borderRadius="20px"
                p="20px"
                align="center"
                gap="14px"
                boxShadow="card"
                cursor="pointer"
                _hover={{ boxShadow: "elevated" }}
                role="group"
              >
                <Flex
                  w="52px"
                  h="52px"
                  borderRadius="16px"
                  bg={action.gradient}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon as={action.icon} boxSize="26px" color="white" aria-hidden="true" />
                </Flex>
                <Box flex="1">
                  <Text fontWeight="700" fontSize="md" color="fg.default">
                    {action.label}
                  </Text>
                  <Text fontSize="sm" color="fg.muted" lineHeight="1.3">
                    {action.desc}
                  </Text>
                </Box>
                <Icon
                  as={LuArrowRight}
                  boxSize="20px"
                  color="fg.muted"
                  transition="transform 0.2s"
                  _groupHover={{ transform: "translateX(4px)", color: "brand.primary" }}
                />
              </MotionFlex>
            </Link>
          ))}
        </SimpleGrid>
      </Box>

      {/* Stats */}
      <Box px={{ base: "16px", md: "40px" }} mt="28px">
        <MotionBox {...fadeInUp} transition={{ delay: 0.4 }}>
          <Flex align="center" gap="8px" mb="16px">
            <Icon as={LuTrendingUp} boxSize="20px" color="brand.primary" aria-hidden="true" />
            <Text as="h2" fontWeight="700" fontSize="lg" color="fg.default">
              Nossa Comunidade
            </Text>
          </Flex>

          <SimpleGrid columns={{ base: 2, md: 4 }} gap="12px">
            {stats.map((stat, i) => (
              <MotionBox
                key={stat.label}
                {...fadeInUp}
                transition={{ delay: 0.5 + i * 0.08 }}
                bg="bg.surface"
                borderRadius="16px"
                p="18px"
                textAlign="center"
                boxShadow="card"
              >
                <Icon
                  as={stat.icon}
                  boxSize="24px"
                  color="brand.primary"
                  aria-hidden="true"
                  mb="8px"
                />
                <Text fontWeight="800" fontSize="xl" color="fg.default">
                  {stat.value}
                </Text>
                <Text fontSize="xs" color="fg.muted" fontWeight="500">
                  {stat.label}
                </Text>
              </MotionBox>
            ))}
          </SimpleGrid>
        </MotionBox>
      </Box>

      {/* Featured section placeholder */}
      <Box px={{ base: "16px", md: "40px" }} mt="28px" mb="32px">
        <MotionBox
          {...fadeInUp}
          transition={{ delay: 0.7 }}
          bg="bg.surface"
          borderRadius="20px"
          p="24px"
          boxShadow="card"
        >
          <Text as="h2" fontWeight="700" fontSize="lg" color="fg.default" mb="8px">
            🌟 Destaques da sua Região
          </Text>
          <Text fontSize="sm" color="fg.muted" lineHeight="1.5">
            Em breve, aqui você verá lojas e cursos em destaque na sua região.
            Fique ligado nas novidades!
          </Text>
          <Flex
            mt="16px"
            gap="8px"
            flexWrap="wrap"
          >
            {["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"].map(
              (region) => (
                <Box
                  key={region}
                  px="14px"
                  py="6px"
                  borderRadius="full"
                  bg="bg.panel"
                  fontSize="xs"
                  fontWeight="600"
                  color="fg.muted"
                  border="1px solid"
                  borderColor="border.default"
                >
                  {region}
                </Box>
              )
            )}
          </Flex>
        </MotionBox>
      </Box>
    </Box>
  );
}
