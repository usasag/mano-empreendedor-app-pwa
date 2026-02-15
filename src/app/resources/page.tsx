"use client";

import { Box, Flex, Text, SimpleGrid, Icon, Badge, Button } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuFileText, LuDownload } from "react-icons/lu";
import { RESOURCES } from "@/lib/constants";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

export default function ResourcesPage() {
    return (
        <Box as="section" aria-label="Recursos para empreendedores" pb="40px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "48px" }}
                pb={{ base: "48px", md: "64px" }}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
                mb="24px"
            >
                <MotionBox
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    maxW="container.xl"
                    mx="auto"
                >
                    <Flex align="center" gap="12px" mb="12px">
                        <Flex
                            w="48px"
                            h="48px"
                            borderRadius="14px"
                            bg="rgba(255,255,255,0.2)"
                            align="center"
                            justify="center"
                            backdropFilter="blur(8px)"
                        >
                            <Icon as={LuFileText} boxSize="24px" color="white" />
                        </Flex>
                        <Text as="h1" fontSize="2xl" fontWeight="800">
                            Recursos
                        </Text>
                    </Flex>
                    <Text fontSize="md" opacity={0.9} maxW="600px" lineHeight="1.6">
                        Ferramentas, planilhas e guias gratuitos para ajudar você a organizar e crescer o seu negócio.
                    </Text>
                </MotionBox>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "40px" }} maxW="container.xl" mx="auto" mt="-24px">
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="20px">
                    {RESOURCES.map((resource, i) => (
                        <MotionBox
                            key={resource.title}
                            {...fadeInUp}
                            transition={{ delay: i * 0.1 }}
                            bg="bg.surface"
                            borderRadius="20px"
                            p="24px"
                            boxShadow="card"
                            display="flex"
                            flexDirection="column"
                            h="100%"
                        >
                            <Flex justify="space-between" align="flex-start" mb="16px">
                                <Flex
                                    w="40px"
                                    h="40px"
                                    borderRadius="12px"
                                    bg="brand.primary/10"
                                    align="center"
                                    justify="center"
                                    color="brand.primary"
                                >
                                    <Icon as={LuFileText} boxSize="20px" />
                                </Flex>
                                <Badge colorPalette="blue" variant="solid" borderRadius="full">
                                    {resource.type}
                                </Badge>
                            </Flex>

                            <Text fontWeight="700" fontSize="lg" mb="8px" lineClamp={2}>
                                {resource.title}
                            </Text>

                            <Text fontSize="sm" color="fg.muted" mb="16px" flex="1">
                                {resource.description}
                            </Text>

                            <Flex align="center" justify="space-between" mt="auto">
                                <Text fontSize="xs" fontWeight="600" color="fg.subtle">
                                    {resource.category}
                                </Text>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    borderRadius="xl"
                                    colorPalette="blue"
                                    onClick={() => window.open(resource.url, "_blank")}
                                >
                                    <Icon as={LuDownload} mr="2" />
                                    Baixar
                                </Button>
                            </Flex>
                        </MotionBox>
                    ))}
                </SimpleGrid>
            </Box>
        </Box>
    );
}
