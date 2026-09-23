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
import { listStores, getApprovedStoreCount, getApprovedProductCount } from "@/features/marketplace/services";
import { listCourses, getApprovedCourseCount } from "@/features/learn/services";
import { Store } from "@/types/store";
import { Course } from "@/types/course";
import { createLogger } from "@/lib/logger";
import { LandingPage } from "@/components/LandingPage";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const log = createLogger("home");

const MotionBox = motion.create(Box);
const MotionFlex = motion.create(Flex);

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const quickActions = [
  {
    labelKey: "home.quickMarketplaceTitle",
    descKey: "home.quickMarketplaceDesc",
    icon: LuStore,
    href: "/marketplace",
    gradient: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
  },
  {
    labelKey: "home.quickLearnTitle",
    descKey: "home.quickLearnDesc",
    icon: LuBookOpen,
    href: "/learn",
    gradient: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)",
  },
  {
    labelKey: "home.quickBazaarTitle",
    descKey: "home.quickBazaarDesc",
    icon: LuHeart,
    href: "/desapega",
    gradient: "linear-gradient(135deg, #EC4899 0%, #DB2777 100%)",
  },
  {
    labelKey: "home.quickMentorshipTitle",
    descKey: "home.quickMentorshipDesc",
    icon: LuHandshake,
    href: "/mentorship",
    gradient: "linear-gradient(135deg, #F97316 0%, #EA580C 100%)",
  },
  {
    labelKey: "home.quickEventsTitle",
    descKey: "home.quickEventsDesc",
    icon: LuCalendar,
    href: "/events",
    gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
  },
  {
    labelKey: "home.quickResourcesTitle",
    descKey: "home.quickResourcesDesc",
    icon: LuFileText,
    href: "/resources",
    gradient: "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)",
  },
];

export default function HomePage() {
  const { user, profile, initialized } = useAuthStore();
  const { t } = useLanguage();
  const [stores, setStores] = useState<Store[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [globalStats, setGlobalStats] = useState({ stores: 0, courses: 0, products: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        const [storesData, coursesData] = await Promise.all([
          listStores(
            profile?.region ? { region: profile.region } : undefined,
            6
          ),
          listCourses(8),
        ]);
        setStores(storesData);
        setCourses(coursesData.slice(0, 4));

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
    { label: t("home.statsStores"), value: String(globalStats.stores || "..."), icon: LuStore },
    { label: t("home.statsCourses"), value: String(globalStats.courses || "..."), icon: LuBookOpen },
    { label: t("home.statsProducts"), value: String(globalStats.products || "..."), icon: LuShoppingCart },
    { label: t("home.statsCommunity"), value: "UDV", icon: LuUsers },
  ];

  return (
    <Box as="main" minH="100dvh" bg="bg.canvas" pb="80px" aria-label={t("home.pageLabel")}>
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
            {user
              ? t("home.greeting", { name: profile?.displayName || user.displayName || "Empreendedor" })
              : t("home.welcome")}
          </Text>
          <Text
            as="h1"
            fontSize={{ base: "3xl", md: "4xl" }}
            fontWeight="900"
            lineHeight="1.1"
            mb="12px"
          >
            {t("common.appName")}
          </Text>
          <Text
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="400"
            opacity={0.85}
            maxW="480px"
            lineHeight="1.5"
          >
            {profile?.region
              ? t("home.heroRegion", { region: profile.region })
              : t("home.heroDefault")}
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
                    {t(action.labelKey)}
                  </Text>
                  <Text fontSize="sm" color="fg.muted" lineHeight="1.3">
                    {t(action.descKey)}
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
              {t("home.communityTitle")}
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
                  {profile?.region ? t("home.storesByRegion", { region: profile.region }) : t("home.featuredStores")}
                </Text>
              </Flex>
              <Link href="/marketplace">
                <Text fontSize="sm" color="brand.primary" fontWeight="600" cursor="pointer">
                  {t("home.seeAll")}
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
                  {t("home.featuredCourses")}
                </Text>
              </Flex>
              <Link href="/learn">
                <Text fontSize="sm" color="brand.primary" fontWeight="600" cursor="pointer">
                  {t("home.seeAllPlural")}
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
                            {course.modules?.reduce((acc, m) => acc + m.lessons.length, 0) || 0} {t("home.lessons")}
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            · {course.enrollmentCount || 0} {t("home.students")}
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
            {t("home.exploreByRegion")}
          </Text>
          <Text fontSize="sm" color="fg.muted" lineHeight="1.5" mb="16px">
            {t("home.exploreByRegionDesc")}
          </Text>
          <Flex
            gap="8px"
            flexWrap="wrap"
          >
            {REGIONS.map((region) => {
              const isOwnRegion = profile?.region === region;
              return (
                <Link key={region} href={`/marketplace?region=${encodeURIComponent(region)}`}>
                  <Box
                    px="14px"
                    py="6px"
                    minH="44px"
                    display="flex"
                    alignItems="center"
                    borderRadius="full"
                    bg={isOwnRegion ? "brand.primary" : "bg.panel"}
                    fontSize="xs"
                    fontWeight="600"
                    color={isOwnRegion ? "white" : "fg.muted"}
                    border="1px solid"
                    borderColor={isOwnRegion ? "brand.primary" : "border.default"}
                    cursor="pointer"
                    // The highlighted chip already sits on brand.primary, so the
                    // shared hover (which turned the text brand.primary) made its
                    // label invisible. It darkens instead and keeps white text.
                    _hover={
                      isOwnRegion
                        ? {
                            bg: "brand.primary.dark",
                            borderColor: "brand.primary.dark",
                            transform: "scale(1.06)",
                          }
                        : {
                            borderColor: "brand.primary",
                            color: "brand.primary",
                            transform: "scale(1.06)",
                          }
                    }
                    transition="all 0.2s"
                  >
                    {region}
                  </Box>
                </Link>
              );
            })}
          </Flex>
        </MotionBox>
      </Box>
    </Box>
  );
}
