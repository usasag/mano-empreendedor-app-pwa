"use client";

import { Box, Flex, Text, Icon, Heading } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuShield } from "react-icons/lu";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { privacyFullContent } from "@/content/legal/privacy-full";

const MotionBox = motion.create(Box);

export default function PrivacidadePage() {
    const router = useRouter();
    const { t, locale } = useLanguage();
    const sections = privacyFullContent[locale];

    return (
        <Box minH="100dvh" bg="bg.canvas">
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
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
                    <Icon as={LuShield} boxSize="28px" />
                    <Heading fontSize="2xl" fontWeight="800">
                        {t("legalPages.privacyTitle")}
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
                            <Section
                                key={section.title}
                                title={section.title}
                                intro={section.intro}
                                subTitles={section.subTitles}
                                bullets={section.bullets}
                            />
                        ))}

                        <Box mt="24px" pt="20px" borderTop="1px solid" borderColor="border.default">
                            <Text fontSize="xs" color="fg.muted" textAlign="center">
                                {t("legalPages.legalFooter")}<br />
                                {t("legalPages.legalCompliance")}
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
    subTitles,
    bullets,
}: {
    title: string;
    intro?: string;
    subTitles?: Array<{ title: string; bullets: string[] }>;
    bullets?: string[];
}) {
    return (
        <Box>
            <Heading as="h2" fontSize="md" fontWeight="700" color="fg.default" mb="8px">
                {title}
            </Heading>
            {intro ? <Paragraph>{intro}</Paragraph> : null}
            {subTitles?.map((sub) => (
                <Box key={sub.title}>
                    <SubTitle>{sub.title}</SubTitle>
                    {sub.bullets.map((bullet) => (
                        <Bullet key={bullet}>{bullet}</Bullet>
                    ))}
                </Box>
            ))}
            {bullets?.map((bullet) => (
                <Bullet key={bullet}>{bullet}</Bullet>
            ))}
        </Box>
    );
}

function Paragraph({ children }: { children: React.ReactNode }) {
    return (
        <Text as="div" fontSize="sm" color="fg.muted" lineHeight="1.7">
            {children}
        </Text>
    );
}

function SubTitle({ children }: { children: React.ReactNode }) {
    return (
        <Text fontSize="sm" fontWeight="600" color="fg.default" mt="12px" mb="4px">
            {children}
        </Text>
    );
}

function Bullet({ children }: { children: React.ReactNode }) {
    return (
        <Flex as="li" gap="8px" align="flex-start" fontSize="sm" color="fg.muted" lineHeight="1.7" mt="4px">
            <Text as="span" color="brand.secondary" fontWeight="700">•</Text>
            <Text as="span">{children}</Text>
        </Flex>
    );
}
