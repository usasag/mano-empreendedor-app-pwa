"use client";

import { Box, Flex, Text, Icon, Heading } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuFileText } from "react-icons/lu";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { termsFullContent } from "@/content/legal/terms-full";

const MotionBox = motion.create(Box);

export default function TermosPage() {
    const router = useRouter();
    const { t, locale } = useLanguage();
    const sections = termsFullContent[locale];

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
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
                    <Icon as={LuFileText} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        {t("legalPages.termsTitle")}
                    </Heading>
                </Flex>
                <Text fontSize="sm" opacity={0.8} mt="8px">
                    {t("legalPages.lastUpdated")}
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
                <Box bg="bg.surface" borderRadius="20px" p="24px" boxShadow="card">
                    <Flex direction="column" gap="20px">
                        {sections.map((section) => (
                            <Section key={section.title} title={section.title} intro={section.intro} bullets={section.bullets} />
                        ))}

                        <Box mt="24px" pt="20px" borderTop="1px solid" borderColor="border.default">
                            <Text fontSize="xs" color="fg.muted" textAlign="center">
                                {t("legalPages.legalFooter")}
                            </Text>
                        </Box>
                    </Flex>
                </Box>
            </MotionBox>
        </Box>
    );
}

function Section({
    title,
    intro,
    bullets,
}: {
    title: string;
    intro?: string;
    bullets?: string[];
}) {
    return (
        <Box>
            <Heading as="h2" fontSize="md" fontWeight="700" color="fg.default" mb="8px">
                {title}
            </Heading>
            {intro ? (
                <Text fontSize="sm" color="fg.muted" lineHeight="1.7">
                    {intro}
                </Text>
            ) : null}
            {bullets?.map((bullet) => (
                <Bullet key={bullet}>{bullet}</Bullet>
            ))}
        </Box>
    );
}

function Bullet({ children }: { children: React.ReactNode }) {
    return (
        <Flex as="li" gap="8px" align="flex-start" fontSize="sm" color="fg.muted" lineHeight="1.7" mt="4px">
            <Text as="span" color="brand.primary" fontWeight="700">•</Text>
            <Text as="span">{children}</Text>
        </Flex>
    );
}
