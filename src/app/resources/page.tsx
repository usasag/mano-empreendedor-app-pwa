"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Button } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuFileText, LuDownload } from "react-icons/lu";
import Link from "next/link";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
};

interface Resource {
    id: string;
    title: string;
    description: string;
    category: "Planejamento" | "Marketing" | "Finanças" | "Jurídico";
    downloadUrl: string;
}

const resources: Resource[] = [
    {
        id: "1",
        title: "Business Model Canvas",
        description: "Modelo visual para descrever, projetar e pivotar seu modelo de negócios.",
        category: "Planejamento",
        downloadUrl: "#",
    },
    {
        id: "2",
        title: "Planilha de Fluxo de Caixa",
        description: "Controle suas entradas e saídas financeiras de forma simples e eficiente.",
        category: "Finanças",
        downloadUrl: "#",
    },
    {
        id: "3",
        title: "Guia de Marketing Digital",
        description: "Estratégias básicas para divulgar seu negócio nas redes sociais.",
        category: "Marketing",
        downloadUrl: "#",
    },
    {
        id: "4",
        title: "Modelo de Contrato",
        description: "Documento base para formalizar serviços com seus clientes.",
        category: "Jurídico",
        downloadUrl: "#",
    },
    {
        id: "5",
        title: "Checklist MEI",
        description: "Passo a passo para abrir sua microempresa individual.",
        category: "Planejamento",
        downloadUrl: "#",
    },
];

export default function ResourcesPage() {
    return (
        <Box as="section" minH="100dvh" pb="80px">
            {/* Header */}
            <Box
                bg="brand.primary"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                color="white"
                position="relative"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" gap="16px" maxW="1200px" mx="auto">
                    <Flex
                        w="56px"
                        h="56px"
                        borderRadius="16px"
                        bg="rgba(255,255,255,0.2)"
                        align="center"
                        justify="center"
                    >
                        <Icon as={LuFileText} boxSize="28px" aria-hidden="true" />
                    </Flex>
                    <Box>
                        <Text as="h1" fontSize="2xl" fontWeight="800">
                            Biblioteca de Recursos
                        </Text>
                        <Text fontSize="sm" opacity={0.9}>
                            Ferramentas e modelos gratuitos para impulsionar seu negócio.
                        </Text>
                    </Box>
                </Flex>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "40px" }} mt="-32px" position="relative" zIndex={1} maxW="1200px" mx="auto">
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="20px">
                    {resources.map((resource, index) => (
                        <MotionBox
                            key={resource.id}
                            initial={{ opacity: 1, y: 0 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 } as never}
                            bg="bg.surface"
                            borderRadius="20px"
                            boxShadow="card"
                            p="20px"
                            display="flex"
                            flexDirection="column"
                            justifyContent="space-between"
                            h="100%"
                        >
                            <Box>
                                <Text
                                    fontSize="xs"
                                    fontWeight="700"
                                    color="brand.primary"
                                    textTransform="uppercase"
                                    mb="8px"
                                >
                                    {resource.category}
                                </Text>
                                <Text fontWeight="700" fontSize="lg" mb="8px" lineHeight="1.3">
                                    {resource.title}
                                </Text>
                                <Text fontSize="sm" color="fg.muted" mb="20px" lineClamp={3}>
                                    {resource.description}
                                </Text>
                            </Box>

                            <Button
                                as={Link}
                                href={resource.downloadUrl}
                                variant="outline"
                                size="sm"
                                width="full"
                                _hover={{ textDecoration: "none", bg: "bg.panel" }}
                            >
                                <Flex align="center" gap="8px">
                                    <Icon as={LuDownload} />
                                    <Text>Baixar Recurso</Text>
                                </Flex>
                            </Button>
                        </MotionBox>
                    ))}
                </SimpleGrid>
            </Box>
        </Box>
    );
}
