"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Input, Badge, Button } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuCalendar, LuMapPin, LuSearch } from "react-icons/lu";
import { useState } from "react";
import { REGIONS, EVENT_CATEGORIES } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const MotionBox = motion.create(Box);

interface Event {
    id: string;
    title: string;
    description: string;
    date: string;
    time: string;
    region: string;
    location: string;
    category: string;
}

const MOCK_EVENTS: Event[] = [
    {
        id: "1",
        title: "Workshop de Gestão Financeira",
        description: "Aprenda a organizar as finanças do seu negócio e planejar o crescimento.",
        date: "2024-05-15",
        time: "14:00",
        region: "Sudeste",
        location: "São Paulo, SP",
        category: "Workshop",
    },
    {
        id: "2",
        title: "Feira de Artesanato Regional",
        description: "Exponha seus produtos e conheça outros artesãos da região.",
        date: "2024-06-10",
        time: "09:00",
        region: "Nordeste",
        location: "Recife, PE",
        category: "Feira",
    },
    {
        id: "3",
        title: "Networking para Empreendedores",
        description: "Encontro para trocar experiências e fazer parcerias.",
        date: "2024-05-20",
        time: "19:00",
        region: "Sul",
        location: "Curitiba, PR",
        category: "Networking",
    },
    {
        id: "4",
        title: "Palestra: Marketing Digital",
        description: "Estratégias para vender mais nas redes sociais.",
        date: "2024-05-25",
        time: "15:00",
        region: "Centro-Oeste",
        location: "Brasília, DF",
        category: "Palestra",
    },
     {
        id: "5",
        title: "Curso Presencial de Costura",
        description: "Técnicas avançadas de corte e costura para iniciantes.",
        date: "2024-06-05",
        time: "08:00",
        region: "Norte",
        location: "Manaus, AM",
        category: "Curso Presencial",
    },
];

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

export default function EventsPage() {
    const [selectedRegion, setSelectedRegion] = useState<string>("");
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [searchTerm, setSearchTerm] = useState("");

    const filteredEvents = MOCK_EVENTS.filter((event) => {
        const matchesRegion = selectedRegion ? event.region === selectedRegion : true;
        const matchesCategory = selectedCategory ? event.category === selectedCategory : true;
        const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              event.description.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesRegion && matchesCategory && matchesSearch;
    });

    const handleRegister = (eventName: string) => {
        toaster.success({
            title: "Inscrição realizada!",
            description: `Você se inscreveu em "${eventName}" com sucesso.`,
        });
    };

    return (
        <Box as="section" aria-label="Eventos" pb="80px">
            <MotionBox
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Text as="h1" fontSize="2xl" fontWeight="800" mb="8px">
                    Eventos e Encontros
                </Text>
                <Text fontSize="md" opacity={0.9} maxW="600px">
                    Participe de workshops, feiras e encontros para aprender e expandir sua rede de contatos.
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
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">Buscar</Text>
                            <Flex align="center" bg="bg.panel" borderRadius="lg" px="12px" h="40px" border="1px solid" borderColor="border.default">
                                <Icon as={LuSearch} color="fg.muted" mr="8px" />
                                <Input
                                    placeholder="Buscar eventos..."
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
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">Região</Text>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder="Todas as regiões"
                                    value={selectedRegion}
                                    onChange={(e) => setSelectedRegion(e.currentTarget.value)}
                                    items={REGIONS}
                                />
                            </NativeSelectRoot>
                        </Box>
                        <Box>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb="4px">Categoria</Text>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder="Todas as categorias"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.currentTarget.value)}
                                    items={EVENT_CATEGORIES}
                                />
                            </NativeSelectRoot>
                        </Box>
                    </SimpleGrid>
                </MotionBox>

                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="16px">
                    {filteredEvents.map((event, index) => (
                        <MotionBox
                            key={event.id}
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
                                <Badge colorPalette="blue" variant="solid" borderRadius="full" px="8px">
                                    {event.category}
                                </Badge>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted">
                                    {event.region}
                                </Text>
                            </Flex>

                            <Text fontWeight="700" fontSize="lg" mb="8px" lineClamp={2}>
                                {event.title}
                            </Text>

                            <Text fontSize="sm" color="fg.muted" mb="16px" lineClamp={3} flex="1">
                                {event.description}
                            </Text>

                            <Box borderTop="1px solid" borderColor="border.default" pt="16px" mt="auto">
                                <Flex align="center" gap="8px" mb="8px" color="fg.muted">
                                    <Icon as={LuCalendar} boxSize="16px" />
                                    <Text fontSize="sm">{new Date(event.date).toLocaleDateString('pt-BR')} às {event.time}</Text>
                                </Flex>
                                <Flex align="center" gap="8px" mb="16px" color="fg.muted">
                                    <Icon as={LuMapPin} boxSize="16px" />
                                    <Text fontSize="sm">{event.location}</Text>
                                </Flex>

                                <Button
                                    w="100%"
                                    colorPalette="blue"
                                    onClick={() => handleRegister(event.title)}
                                >
                                    Inscrever-se
                                </Button>
                            </Box>
                        </MotionBox>
                    ))}
                </SimpleGrid>

                {filteredEvents.length === 0 && (
                    <Flex justify="center" py="40px" direction="column" align="center" color="fg.muted">
                        <Icon as={LuCalendar} boxSize="48px" mb="16px" opacity={0.5} />
                        <Text>Nenhum evento encontrado com os filtros selecionados.</Text>
                    </Flex>
                )}
            </Box>
        </Box>
    );
}
