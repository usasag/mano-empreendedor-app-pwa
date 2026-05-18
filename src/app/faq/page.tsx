"use client";

import { Box, Flex, Text, Icon, Heading, Accordion } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuCircleHelp, LuStore, LuBookOpen, LuUsers, LuShield, LuCreditCard } from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { faqContent } from "@/content/legal/faq";

const MotionBox = motion.create(Box);

const iconByCategoryId = {
    general: LuCircleHelp,
    marketplace: LuStore,
    courses: LuBookOpen,
    mentorship: LuUsers,
    bazaar: LuStore,
    privacy: LuShield,
} as const;

export default function FAQPage() {
    const router = useRouter();
    const { t, locale } = useLanguage();
    const faqData = faqContent[locale];

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)"
                px="24px"
                pt="48px"
                pb="32px"
                color="white"
            >
                <Box
                    as="button"
                    onClick={() => router.back()}
                    bg="transparent"
                    border="none"
                    cursor="pointer"
                    _hover={{ opacity: 1 }}
                >
                    <Flex align="center" gap="6px" mb="16px" opacity={0.85}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            {t("legalPages.back")}
                        </Text>
                    </Flex>
                </Box>
                <Flex align="center" gap="12px">
                    <Icon as={LuCircleHelp} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        {t("legalPages.faqTitle")}
                    </Heading>
                </Flex>
                <Text fontSize="sm" opacity={0.8} mt="8px">
                    {t("legalPages.faqSubtitle")}
                </Text>
            </MotionBox>

            <MotionBox
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                maxW="800px"
                mx="auto"
                px="24px"
                py="32px"
            >
                <Flex direction="column" gap="24px">
                    {faqData.map((category, catIndex) => (
                        <MotionBox
                            key={category.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + catIndex * 0.05 }}
                            bg="bg.surface"
                            borderRadius="20px"
                            p="20px"
                            boxShadow="card"
                        >
                            <Flex align="center" gap="12px" mb="16px">
                                <Flex
                                    w="40px"
                                    h="40px"
                                    borderRadius="12px"
                                    bg={`${category.color}15`}
                                    align="center"
                                    justify="center"
                                >
                                    <Icon as={iconByCategoryId[category.id]} boxSize="20px" color={category.color} />
                                </Flex>
                                <Heading fontSize="md" fontWeight="700" color="fg.default">
                                    {category.category}
                                </Heading>
                            </Flex>

                            <Accordion.Root collapsible multiple variant="enclosed">
                                {category.questions.map((item, qIndex) => (
                                    <Accordion.Item key={qIndex} value={`${catIndex}-${qIndex}`} border="none" mb="8px">
                                        <Accordion.ItemTrigger
                                            bg="bg.panel"
                                            borderRadius="12px"
                                            px="16px"
                                            py="12px"
                                            _hover={{ bg: "bg.subtle" }}
                                            _expanded={{ bg: "bg.subtle", borderRadius: "12px 12px 0 0" }}
                                        >
                                            <Text fontSize="sm" fontWeight="600" color="fg.default" textAlign="left">
                                                {item.q}
                                            </Text>
                                            <Accordion.ItemIndicator />
                                        </Accordion.ItemTrigger>
                                        <Accordion.ItemContent
                                            bg="bg.panel"
                                            borderRadius="0 0 12px 12px"
                                            px="16px"
                                            pb="12px"
                                        >
                                            <Text fontSize="sm" color="fg.muted" lineHeight="1.7">
                                                {item.a}
                                            </Text>
                                        </Accordion.ItemContent>
                                    </Accordion.Item>
                                ))}
                            </Accordion.Root>
                        </MotionBox>
                    ))}

                    <Box bg="bg.surface" borderRadius="20px" p="20px" boxShadow="card">
                        <Flex align="center" gap="12px" mb="12px">
                            <Icon as={LuCreditCard} boxSize="20px" color="fg.muted" />
                            <Heading fontSize="md" fontWeight="700" color="fg.default">
                                {t("legalPages.legalDocsTitle")}
                            </Heading>
                        </Flex>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            {t("legalPages.legalDocsSubtitle")}
                        </Text>
                        <Flex gap="12px" flexWrap="wrap">
                            <Link href="/termos">
                                <Box
                                    as="span"
                                    px="16px"
                                    py="10px"
                                    borderRadius="full"
                                    bg="brand.primary"
                                    color="white"
                                    fontWeight="600"
                                    fontSize="sm"
                                    cursor="pointer"
                                    _hover={{ opacity: 0.9 }}
                                >
                                    {t("legalPages.termsTitle")}
                                </Box>
                            </Link>
                            <Link href="/privacidade">
                                <Box
                                    as="span"
                                    px="16px"
                                    py="10px"
                                    borderRadius="full"
                                    bg="brand.secondary"
                                    color="white"
                                    fontWeight="600"
                                    fontSize="sm"
                                    cursor="pointer"
                                    _hover={{ opacity: 0.9 }}
                                >
                                    {t("legalPages.privacyTitle")}
                                </Box>
                            </Link>
                        </Flex>
                    </Box>

                    <Box bg="bg.surface" borderRadius="20px" p="20px" boxShadow="card">
                        <Text fontSize="sm" color="fg.muted" textAlign="center">
                            {t("legalPages.notFoundHelp")}
                        </Text>
                    </Box>
                </Flex>
            </MotionBox>
        </Box>
    );
}
