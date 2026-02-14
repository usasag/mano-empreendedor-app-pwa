"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Badge } from "@chakra-ui/react";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { motion } from "framer-motion";
import { LuCalendar, LuMapPin, LuClock } from "react-icons/lu";
import { useState } from "react";
import { REGIONS, REGION_DETAILS } from "@/lib/constants";
import type { BrazilRegion } from "@/types";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
};

interface Event {
    id: string;
    title: string;
    description: string;
    date: string;
    time: string;
    region: BrazilRegion | "Online";
    location: string;
    type: "Workshop" | "Feira" | "Palestra" | "Networking";
}

const mockEvents: Event[] = [
    {
        id: "1",
        title: "Feira de Empreendedorismo Local",
        description: "Encontro de produtores e comerciantes da região para exposição de produtos.",
        date: "2024-05-20",
        time: "09:00 - 18:00",
        region: "Sudeste",
        location: "Centro de Convenções, SP",
        type: "Feira",
    },
    {
        id: "2",
        title: "Workshop: Marketing Digital para Iniciantes",
        description: "Aprenda a usar as redes sociais para vender mais.",
        date: "2024-06-10",
        time: "14:00 - 17:00",
        region: "Online",
        location: "Zoom",
        type: "Workshop",
    },
     {
        id: "3",
        title: "Encontro de Negócios do Norte",
        description: "Networking e oportunidades de parceria para empresas locais.",
        date: "2024-07-15",
        time: "19:00 - 22:00",
        region: "Norte",
        location: "Manaus, AM",
        type: "Networking",
    },
     {
        id: "4",
        title: "Palestra: Finanças Pessoais e Empresariais",
        description: "Como separar as contas e organizar o fluxo de caixa.",
        date: "2024-08-05",
        time: "10:00 - 12:00",
        region: "Sul",
        location: "Curitiba, PR",
        type: "Palestra",
    },
];

export default function EventsPage() {
    const [selectedRegion, setSelectedRegion] = useState<BrazilRegion | "Todos" | "Online">("Todos");

    const filteredEvents = mockEvents.filter((event) => {
        if (selectedRegion === "Todos") return true;
        return event.region === selectedRegion;
    });

    return (
        <Box as="section" minH="100dvh" pb="80px">
            {/* Header */}
            <Box
                bg="brand.secondary"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                color="white"
                position="relative"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" gap="16px" maxW="1200px" mx="auto" direction={{ base: "column", md: "row" }} justify="space-between">
                    <Flex align="center" gap="16px">
                        <Flex
                            w="56px"
                            h="56px"
                            borderRadius="16px"
                            bg="rgba(255,255,255,0.2)"
                            align="center"
                            justify="center"
                        >
                            <Icon as={LuCalendar} boxSize="28px" aria-hidden="true" />
                        </Flex>
                        <Box>
                            <Text as="h1" fontSize="2xl" fontWeight="800">
                                Agenda de Eventos
                            </Text>
                            <Text fontSize="sm" opacity={0.9}>
                                Participe de eventos e expanda sua rede de contatos.
                            </Text>
                        </Box>
                    </Flex>

                    {/* Filter */}
                    <Box mt={{ base: "20px", md: "0" }} w={{ base: "100%", md: "250px" }}>
                        <NativeSelectRoot size="sm">
                             <NativeSelectField
                                value={selectedRegion}
                                onChange={(e) => setSelectedRegion(e.currentTarget.value as BrazilRegion | "Todos" | "Online")}
                                bg="white"
                                color="fg.default"
                                borderRadius="12px"
                             >
                                <option value="Todos">Todas as Regiões</option>
                                <option value="Online">Online</option>
                                {REGIONS.map((region) => (
                                    <option key={region} value={region}>
                                        {REGION_DETAILS[region].label} {REGION_DETAILS[region].emoji}
                                    </option>
                                ))}
                             </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                </Flex>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "40px" }} mt="-32px" position="relative" zIndex={1} maxW="1200px" mx="auto">
                {filteredEvents.length === 0 ? (
                     <Box textAlign="center" py="40px" bg="bg.surface" borderRadius="20px" boxShadow="card">
                        <Text color="fg.muted">Nenhum evento encontrado para esta região.</Text>
                     </Box>
                ) : (
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="20px">
                        {filteredEvents.map((event, index) => (
                            <MotionBox
                                key={event.id}
                                initial={{ opacity: 1, y: 0 }}
                                animate={{ opacity: 1, y: 0 }}
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                transition={{ delay: index * 0.1 } as any}
                                bg="bg.surface"
                                borderRadius="20px"
                                boxShadow="card"
                                p="0"
                                overflow="hidden"
                                h="100%"
                                display="flex"
                                flexDirection="column"
                            >
                                <Box bg="gray.100" h="100px" position="relative">
                                     <Flex align="center" justify="center" h="100%" color="gray.400">
                                        <Icon as={LuCalendar} boxSize="40px" opacity={0.5} />
                                     </Flex>
                                     <Badge
                                        position="absolute"
                                        top="12px"
                                        right="12px"
                                        bg={event.region === "Online" ? "purple.500" : "blue.500"}
                                        color="white"
                                        variant="solid"
                                        px={2}
                                        borderRadius="md"
                                     >
                                        {event.type}
                                     </Badge>
                                </Box>
                                <Box p="20px" flex="1" display="flex" flexDirection="column">
                                    <Text
                                        fontSize="xs"
                                        fontWeight="700"
                                        color="brand.secondary"
                                        textTransform="uppercase"
                                        mb="4px"
                                    >
                                        {new Date(event.date).toLocaleDateString("pt-BR", { day: 'numeric', month: 'long' })}
                                    </Text>
                                    <Text fontWeight="700" fontSize="lg" mb="8px" lineHeight="1.3">
                                        {event.title}
                                    </Text>
                                    <Text fontSize="sm" color="fg.muted" mb="16px" lineClamp={2} flex="1">
                                        {event.description}
                                    </Text>

                                    <Flex direction="column" gap="8px" mt="auto">
                                        <Flex align="center" gap="8px" fontSize="xs" color="fg.muted">
                                            <Icon as={LuClock} />
                                            <Text>{event.time}</Text>
                                        </Flex>
                                        <Flex align="center" gap="8px" fontSize="xs" color="fg.muted">
                                            <Icon as={LuMapPin} />
                                            <Text>{event.location} ({event.region})</Text>
                                        </Flex>
                                    </Flex>
                                </Box>
                            </MotionBox>
                        ))}
                    </SimpleGrid>
                )}
            </Box>
        </Box>
    );
}
