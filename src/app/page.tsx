"use client";

import { Box, Flex, Text, Icon, SimpleGrid } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
  MdStorefront,
  MdMenuBook,
  MdTrendingUp,
  MdGroup,
  MdArrowForward,
  MdStar,
} from "react-icons/md";
import Link from "next/link";

const MotionBox = motion.create(Box);
const MotionFlex = motion.create(Flex);

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const stats = [
  { label: "Membros", value: "25.000+", icon: MdGroup },
  { label: "Lojas ativas", value: "350+", icon: MdStorefront },
  { label: "Cursos", value: "120+", icon: MdMenuBook },
  { label: "Avaliação média", value: "4.8", icon: MdStar },
];

const quickActions = [
  {
    label: "Marketplace",
    desc: "Explore lojas e produtos da sua região",
    icon: MdStorefront,
    href: "/marketplace",
    gradient: "linear-gradient(135deg, #1976D2 0%, #2196F3 100%)",
  },
  {
    label: "Aprender",
    desc: "Cursos e capacitação para empreendedores",
    icon: MdMenuBook,
    href: "/learn",
    gradient: "linear-gradient(135deg, #00ACC1 0%, #26C6DA 100%)",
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
        bg="linear-gradient(135deg, #1976D2 0%, #1565C0 60%, #00ACC1 100%)"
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
                bg="white"
                borderRadius="20px"
                p="20px"
                align="center"
                gap="14px"
                boxShadow="0 4px 20px rgba(0,0,0,0.06)"
                cursor="pointer"
                _hover={{ boxShadow: "0 8px 30px rgba(0,0,0,0.10)" }}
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
                  <Text fontWeight="700" fontSize="md" color="gray.800">
                    {action.label}
                  </Text>
                  <Text fontSize="sm" color="gray.500" lineHeight="1.3">
                    {action.desc}
                  </Text>
                </Box>
                <Icon
                  as={MdArrowForward}
                  boxSize="20px"
                  color="gray.300"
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
            <Icon as={MdTrendingUp} boxSize="20px" color="brand.primary" aria-hidden="true" />
            <Text as="h2" fontWeight="700" fontSize="lg" color="gray.800">
              Nossa Comunidade
            </Text>
          </Flex>

          <SimpleGrid columns={{ base: 2, md: 4 }} gap="12px">
            {stats.map((stat, i) => (
              <MotionBox
                key={stat.label}
                {...fadeInUp}
                transition={{ delay: 0.5 + i * 0.08 }}
                bg="white"
                borderRadius="16px"
                p="18px"
                textAlign="center"
                boxShadow="0 2px 12px rgba(0,0,0,0.04)"
              >
                <Icon
                  as={stat.icon}
                  boxSize="24px"
                  color="brand.primary"
                  aria-hidden="true"
                  mb="8px"
                />
                <Text fontWeight="800" fontSize="xl" color="gray.800">
                  {stat.value}
                </Text>
                <Text fontSize="xs" color="gray.500" fontWeight="500">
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
          bg="white"
          borderRadius="20px"
          p="24px"
          boxShadow="0 2px 12px rgba(0,0,0,0.04)"
        >
          <Text as="h2" fontWeight="700" fontSize="lg" color="gray.800" mb="8px">
            🌟 Destaques da sua Região
          </Text>
          <Text fontSize="sm" color="gray.500" lineHeight="1.5">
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
                  bg="gray.50"
                  fontSize="xs"
                  fontWeight="600"
                  color="gray.600"
                  border="1px solid"
                  borderColor="gray.100"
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
