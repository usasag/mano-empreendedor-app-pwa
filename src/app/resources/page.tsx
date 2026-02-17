"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Input, Badge, Button } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuFileText, LuDownload, LuSearch } from "react-icons/lu";
import { useState } from "react";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const MotionBox = motion.create(Box);

interface Resource {
    id: string;
    title: string;
    description: string;
    category: string;
    type: string; // PDF, XLS, DOC, etc.
}

const MOCK_RESOURCES: Resource[] = [
    {
        id: "1",
        title: "Modelo de Plano de Negócios",
        description: "Estrutura completa para você planejar seu novo empreendimento.",
        category: "Gestão",
        type: "DOC",
    },
    {
        id: "2",
        title: "Planilha de Fluxo de Caixa",
        description: "Controle as entradas e saídas do seu negócio com facilidade.",
        category: "Finanças",
        type: "XLS",
    },
    {
        id: "3",
        title: "Guia de Marketing para Instagram",
        description: "Dicas práticas para crescer seu perfil e vender mais.",
        category: "Marketing",
        type: "PDF",
    },
    {
        id: "4",
        title: "Modelo de Contrato de Prestação de Serviços",
        description: "Segurança jurídica para suas negociações.",
        category: "Jurídico",
        type: "DOC",
    },
    {
        id: "5",
        title: "Checklist de Abertura de Empresa",
        description: "Passo a passo para formalizar o seu negócio.",
        category: "Gestão",
        type: "PDF",
    },
    {
        id: "6",
        title: "Script de Vendas por WhatsApp",
        description: "Modelos de mensagens para converter clientes.",
        category: "Vendas",
        type: "PDF",
    },
];

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

export default function ResourcesPage() {
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [searchTerm, setSearchTerm] = useState("");

    const filteredResources = MOCK_RESOURCES.filter((resource) => {
        const matchesCategory = selectedCategory ? resource.category === selectedCategory : true;
        const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              resource.description.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const handleDownload = (resourceName: string) => {
        toaster.success({
            title: "Download iniciado!",
            description: `Baixando "${resourceName}"...`,
        });
    };

    return (
        <Box as="section" aria-label="Recursos" pb="80px">
            <MotionBox
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 60%, #3B82F6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Text as="h1" fontSize="2xl" fontWeight="800" mb="8px">
                    Recursos Gratuitos
                </Text>
                <Text fontSize="md" opacity={0.9} maxW="600px">
                    Ferramentas, planilhas e guias para ajudar no dia a dia do seu negócio.
                </Text>
            </MotionBox>

            <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={2}>
                 <MotionBox
                    {...fadeInUp}
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="20px"
                    mb="24px"
                >
                    <SimpleGrid columns={{ base: 1, md: 3 }} gap="16px">
                        <Box gridColumn={{ md: "span 2" }}>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">Buscar</Text>
                            <Flex align="center" bg="bg.panel" borderRadius="lg" px="12px" h="40px" border="1px solid" borderColor="border.default">
                                <Icon as={LuSearch} color="fg.muted" mr="8px" />
                                <Input
                                    placeholder="Buscar recursos..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    fontSize="sm"
                                    h="full"
                                    border="none"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    padding="0"
                                />
                            </Flex>
                        </Box>
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">Categoria</Text>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder="Todas as categorias"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.currentTarget.value)}
                                    items={RESOURCE_CATEGORIES}
                                />
                            </NativeSelectRoot>
                        </Box>
                    </SimpleGrid>
                </MotionBox>

                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="16px">
                    {filteredResources.map((resource, index) => (
                        <MotionBox
                            key={resource.id}
                            {...fadeInUp}
                            transition={{ delay: index * 0.1 }}
                            bg="bg.surface"
                            borderRadius="16px"
                            p="20px"
                            boxShadow="card"
                            display="flex"
                            flexDirection="column"
                        >
                            <Flex justify="space-between" align="start" mb="12px">
                                <Badge colorPalette="teal" variant="solid" borderRadius="full" px="8px">
                                    {resource.category}
                                </Badge>
                                <Badge variant="outline" borderRadius="full" px="8px" fontSize="xs">
                                    {resource.type}
                                </Badge>
                            </Flex>

                            <Flex align="start" gap="12px" mb="8px">
                                <Flex
                                    w="40px"
                                    h="40px"
                                    bg="brand.secondary/10"
                                    borderRadius="lg"
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                    color="brand.secondary"
                                >
                                    <Icon as={LuFileText} boxSize="20px" />
                                </Flex>
                                <Box>
                                    <Text fontWeight="700" fontSize="md" lineClamp={2}>
                                        {resource.title}
                                    </Text>
                                </Box>
                            </Flex>

                            <Text fontSize="sm" color="fg.muted" mb="20px" lineClamp={3} flex="1" pl="52px">
                                {resource.description}
                            </Text>

                            <Button
                                variant="outline"
                                w="100%"
                                onClick={() => handleDownload(resource.title)}
                                size="sm"
                            >
                                <Icon as={LuDownload} mr="2px" />
                                Baixar Agora
                            </Button>
                        </MotionBox>
                    ))}
                </SimpleGrid>

                {filteredResources.length === 0 && (
                    <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                        <Icon as={LuFileText} boxSize="48px" mb="16px" opacity={0.5} />
                        <Text>Nenhum recurso encontrado com os filtros selecionados.</Text>
                    </Flex>
                )}
            </Box>
        </Box>
    );
}
