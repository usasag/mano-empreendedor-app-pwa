"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Spinner, Badge } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
  LuStore,
  LuBookOpen,
  LuTrendingUp,
  LuUsers,
  LuArrowRight,
  LuShoppingCart,
  LuGraduationCap,
  LuCalendar,
  LuFileText,
  LuHeart,
  LuHandshake,
} from "react-icons/lu";
import Link from "next/link";
import { REGIONS } from "@/lib/constants";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { listStores, listAllProducts, getApprovedStoreCount, getApprovedProductCount } from "@/features/marketplace/services";
import { listCourses, getApprovedCourseCount } from "@/features/learn/services";
import { Store, Product } from "@/types/store";
import { Course } from "@/types/course";
import { createLogger } from "@/lib/logger";
import { LandingPage } from "@/components/LandingPage";

const log = createLogger("home");

const MotionBox = motion.create(Box);
const MotionFlex = motion.create(Flex);

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const quickActions = [
  {
    label: "Mercado Pro-família",
    desc: "Explore lojas e produtos da sua região",
    icon: LuStore,
    href: "/marketplace",
    gradient: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
  },
  {
    label: "Aprender",
    desc: "Cursos e capacitação para empreendedores",
    icon: LuBookOpen,
    href: "/learn",
    gradient: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)",
  },
  {
    label: "Desapego",
    desc: "Bazar solidário entre sócios da comunidade",
    icon: LuHeart,
    href: "/desapega",
    gradient: "linear-gradient(135deg, #EC4899 0%, #DB2777 100%)",
  },
  {
    label: "Mentoria",
    desc: "Conecte-se com mentores experientes",
    icon: LuHandshake,
    href: "/mentorship",
    gradient: "linear-gradient(135deg, #F97316 0%, #EA580C 100%)",
  },
  {
    label: "Eventos",
    desc: "Participe de encontros e workshops",
    icon: LuCalendar,
    href: "/events",
    gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
  },
  {
    label: "Recursos",
    desc: "Baixe materiais para seu negócio",
    icon: LuFileText,
    href: "/resources",
    gradient: "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)",
  },
];

export default function HomePage() {
  const { user, profile, initialized } = useAuthStore();
  const [stores, setStores] = useState<Store[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [globalStats, setGlobalStats] = useState({ stores: 0, courses: 0, products: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        const [storesData, coursesData, productsData] = await Promise.all([
          listStores(
            profile?.region ? { region: profile.region } : undefined,
            6
          ),
          listCourses(),
          listAllProducts(
            profile?.region ? { region: profile.region } : undefined,
            8
          ),
        ]);
        setStores(storesData);
        setCourses(coursesData.slice(0, 4));
        setProducts(productsData);

        const [storeCount, courseCount, productCount] = await Promise.all([
          getApprovedStoreCount(),
          getApprovedCourseCount(),
          getApprovedProductCount(),
        ]);
        setGlobalStats({ stores: storeCount, courses: courseCount, products: productCount });
      } catch (error) {
        log.error("Failed to load home data:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [profile?.region, user]);

  if (!initialized) {
    return (
      <Flex minH="100dvh" align="center" justify="center">
        <Spinner size="lg" color="brand.primary" />
      </Flex>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  const stats = [
    { label: "Lojas", value: String(globalStats.stores || "..."), icon: LuStore },
    { label: "Cursos", value: String(globalStats.courses || "..."), icon: LuBookOpen },
    { label: "Produtos", value: String(globalStats.products || "..."), icon: LuShoppingCart },
    { label: "Comunidade", value: "UDV", icon: LuUsers },
  ];

  return (
    <Box as="main" minH="100dvh" bg="bg.canvas" pb="80px" aria-label="Página inicial">
      {/* Hero Section */}
      <MotionBox
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
        color="white"
        px={{ base: "20px", md: "40px" }}
        pt={{ base: "40px", md: "48px" }}
        pb={{ base: "48px", md: "56px" }}
        borderRadius={{ base: "0 0 28px 28px", md: "20px" }}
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
            {user ? `Olá, ${profile?.displayName || user.displayName || "Empreendedor"}!` : "Bem-vindo à"}
          </Text>
          <Text
            as="h1"
            fontSize={{ base: "3xl", md: "4xl" }}
            fontWeight="900"
            lineHeight="1.1"
            mb="12px"
          >
            Mercado Pro-família
          </Text>
          <Text
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="400"
            opacity={0.85}
            maxW="480px"
            lineHeight="1.5"
          >
            {profile?.region
              ? `Conectando empreendedores da região ${profile.region}.`
              : "Conectando empreendedores e educadores da nossa comunidade em todo o Brasil."}
          </Text>
        </MotionBox>
      </MotionBox>

      {/* Quick Actions */}
      <Box px={{ base: "16px", md: "16px" }} mt="-24px" position="relative" zIndex={1}>
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="14px">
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
      <Box px={{ base: "16px", md: "16px" }} mt="28px">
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

      {/* Featured Stores */}
      {!loading && stores.length > 0 && (
        <Box px={{ base: "16px", md: "16px" }} mt="28px">
          <MotionBox {...fadeInUp} transition={{ delay: 0.6 }}>
            <Flex align="center" justify="space-between" mb="16px">
              <Flex align="center" gap="8px">
                <Icon as={LuStore} boxSize="20px" color="brand.primary" aria-hidden="true" />
                <Text as="h2" fontWeight="700" fontSize="lg" color="fg.default">
                  {profile?.region ? `Lojas - ${profile.region}` : "Lojas em Destaque"}
                </Text>
              </Flex>
              <Link href="/marketplace">
                <Text fontSize="sm" color="brand.primary" fontWeight="600" cursor="pointer">
                  Ver todas
                </Text>
              </Link>
            </Flex>

            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3, xl: 4 }} gap="12px">
              {stores.slice(0, 6).map((store) => (
                <Link key={store.id} href={`/marketplace/${store.id}`}>
                  <Box
                    bg="bg.surface"
                    borderRadius="16px"
                    p="16px"
                    boxShadow="card"
                    cursor="pointer"
                    _hover={{ boxShadow: "elevated" }}
                    transition="box-shadow 0.2s"
                  >
                    <Flex align="center" gap="12px">
                      <Flex
                        w="44px"
                        h="44px"
                        borderRadius="12px"
                        bg="brand.primary"
                        align="center"
                        justify="center"
                        flexShrink={0}
                        color="white"
                        fontWeight="800"
                        fontSize="lg"
                      >
                        {store.name.charAt(0).toUpperCase()}
                      </Flex>
                      <Box flex="1" minW={0}>
                        <Text fontWeight="600" fontSize="sm" color="fg.default" lineClamp={1}>
                          {store.name}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                          {store.region} · {store.categories?.join(", ")}
                        </Text>
                      </Box>
                    </Flex>
                  </Box>
                </Link>
              ))}
            </SimpleGrid>
          </MotionBox>
        </Box>
      )}

      {/* Featured Courses */}
      {!loading && courses.length > 0 && (
        <Box px={{ base: "16px", md: "16px" }} mt="28px">
          <MotionBox {...fadeInUp} transition={{ delay: 0.7 }}>
            <Flex align="center" justify="space-between" mb="16px">
              <Flex align="center" gap="8px">
                <Icon as={LuGraduationCap} boxSize="20px" color="brand.secondary" aria-hidden="true" />
                <Text as="h2" fontWeight="700" fontSize="lg" color="fg.default">
                  Cursos Disponíveis
                </Text>
              </Flex>
              <Link href="/learn">
                <Text fontSize="sm" color="brand.primary" fontWeight="600" cursor="pointer">
                  Ver todos
                </Text>
              </Link>
            </Flex>

            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="12px">
              {courses.map((course) => (
                <Link key={course.id} href={`/learn/${course.id}`}>
                  <Box
                    bg="bg.surface"
                    borderRadius="16px"
                    p="16px"
                    boxShadow="card"
                    cursor="pointer"
                    _hover={{ boxShadow: "elevated" }}
                    transition="box-shadow 0.2s"
                  >
                    <Flex gap="12px">
                      <Flex
                        w="52px"
                        h="52px"
                        borderRadius="12px"
                        bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon as={LuBookOpen} boxSize="24px" color="white" />
                      </Flex>
                      <Box flex="1" minW={0}>
                        <Text fontWeight="600" fontSize="sm" color="fg.default" lineClamp={1}>
                          {course.title}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" lineClamp={2} lineHeight="1.4">
                          {course.description}
                        </Text>
                        <Flex align="center" gap="8px" mt="6px">
                          <Badge colorPalette="blue" fontSize="2xs" px={2} py={0.5} borderRadius="full" textTransform="capitalize">
                            {course.level}
                          </Badge>
                          <Text fontSize="xs" color="fg.muted">
                            {course.modules?.reduce((acc, m) => acc + m.lessons.length, 0) || 0} aulas
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            · {course.enrollmentCount || 0} alunos
                          </Text>
                        </Flex>
                      </Box>
                    </Flex>
                  </Box>
                </Link>
              ))}
            </SimpleGrid>
          </MotionBox>
        </Box>
      )}

      {/* Loading state */}
      {loading && (
        <Flex justify="center" py={8}>
          <Spinner size="lg" color="brand.primary" />
        </Flex>
      )}

      {/* Region highlights */}
      <Box px={{ base: "16px", md: "16px" }} mt="28px" mb="32px">
        <MotionBox
          {...fadeInUp}
          transition={{ delay: 0.8 }}
          bg="bg.surface"
          borderRadius="20px"
          p="24px"
          boxShadow="card"
        >
          <Text as="h2" fontWeight="700" fontSize="lg" color="fg.default" mb="8px">
            Explore por Região
          </Text>
          <Text fontSize="sm" color="fg.muted" lineHeight="1.5" mb="16px">
            Encontre lojas e produtos de empreendedores da sua região.
          </Text>
          <Flex
            gap="8px"
            flexWrap="wrap"
          >
            {REGIONS.map((region) => (
              <Link key={region} href={`/marketplace?region=${region}`}>
                <Box
                  px="14px"
                  py="6px"
                  borderRadius="full"
                  bg={profile?.region === region ? "brand.primary" : "bg.panel"}
                  fontSize="xs"
                  fontWeight="600"
                  color={profile?.region === region ? "white" : "fg.muted"}
                  border="1px solid"
                  borderColor={profile?.region === region ? "brand.primary" : "border.default"}
                  cursor="pointer"
                  _hover={{ borderColor: "brand.primary", color: "brand.primary" }}
                  transition="all 0.2s"
                >
                  {region}
                </Box>
              </Link>
            ))}
          </Flex>
        </MotionBox>
      </Box>
    </Box>
  );
}
