"use client";

import { Box, Flex, Text, SimpleGrid, Icon, Badge } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuCalendar, LuMapPin } from "react-icons/lu";
import { EVENTS } from "@/lib/constants";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
};

export default function EventsPage() {
    return (
        <Box as="section" aria-label="Eventos regionais" pb="40px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #F59E0B 0%, #D97706 100%)"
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
                            <Icon as={LuCalendar} boxSize="24px" color="white" />
                        </Flex>
                        <Text as="h1" fontSize="2xl" fontWeight="800">
                            Eventos
                        </Text>
                    </Flex>
                    <Text fontSize="md" opacity={0.9} maxW="600px" lineHeight="1.6">
                        Participe de encontros, workshops e feiras para expandir sua rede e conhecimentos.
                    </Text>
                </MotionBox>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "40px" }} maxW="container.xl" mx="auto" mt="-24px">
                <SimpleGrid columns={{ base: 1, md: 2 }} gap="20px">
                    {EVENTS.map((event, i) => (
                        <MotionBox
                            key={event.title}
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
                                <Flex direction="column">
                                    <Text fontWeight="800" fontSize="xl" mb="4px" lineClamp={2}>
                                        {event.title}
                                    </Text>
                                    <Flex align="center" gap="6px" color="fg.muted">
                                        <Icon as={LuCalendar} boxSize="14px" />
                                        <Text fontSize="sm">{event.date}</Text>
                                    </Flex>
                                </Flex>
                                <Badge colorPalette="orange" variant="solid" borderRadius="full">
                                    {event.region}
                                </Badge>
                            </Flex>

                            <Text fontSize="sm" color="fg.muted" mb="16px" flex="1">
                                {event.description}
                            </Text>

                            <Flex align="center" gap="6px" mt="auto" color="fg.subtle">
                                <Icon as={LuMapPin} boxSize="14px" />
                                <Text fontSize="xs" fontWeight="600">
                                    {event.location}
                                </Text>
                            </Flex>
                        </MotionBox>
                    ))}
                </SimpleGrid>
            </Box>
        </Box>
    );
}
