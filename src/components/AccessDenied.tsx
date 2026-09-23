"use client";

import Link from "next/link";
import { Box, Button, Flex, Icon, Stack, Text } from "@chakra-ui/react";
import { LuLock, LuHouse, LuLifeBuoy } from "react-icons/lu";

interface AccessDeniedProps {
    /** What the person tried to open, in plain words. */
    area: string;
    /** Who is allowed, phrased for someone with no idea what a "role" is. */
    who: string;
}

/**
 * Shown instead of bouncing someone to the home page.
 *
 * A silent redirect leaves a non-technical visitor thinking the app is broken:
 * they clicked something and landed somewhere else with no explanation. This
 * says what happened, why, and what to do next.
 */
export function AccessDenied({ area, who }: AccessDeniedProps) {
    return (
        <Flex minH="70vh" align="center" justify="center" px={4} py={10}>
            <Box
                bg="bg.surface"
                borderRadius="xl"
                boxShadow="sm"
                p={{ base: 6, md: 8 }}
                maxW="480px"
                w="100%"
                textAlign="center"
            >
                <Flex
                    align="center"
                    justify="center"
                    w="56px"
                    h="56px"
                    mx="auto"
                    mb={4}
                    borderRadius="full"
                    bg="bg.muted"
                >
                    <Icon as={LuLock} boxSize="26px" color="fg.muted" />
                </Flex>

                <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="700" color="fg.default" mb={2}>
                    Esta área é restrita
                </Text>
                <Text fontSize="sm" color="fg.muted" mb={1}>
                    A página <strong>{area}</strong> só pode ser aberta por {who}.
                </Text>
                <Text fontSize="sm" color="fg.muted" mb={6}>
                    Você não fez nada errado — sua conta simplesmente não tem essa
                    permissão. Se você precisa dela, fale com a administração.
                </Text>

                <Stack gap={3}>
                    <Button asChild bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} w="100%">
                        <Link href="/">
                            <Icon as={LuHouse} />
                            Voltar para o início
                        </Link>
                    </Button>
                    <Button asChild variant="outline" w="100%">
                        <Link href="/tickets">
                            <Icon as={LuLifeBuoy} />
                            Pedir acesso pelo suporte
                        </Link>
                    </Button>
                </Stack>
            </Box>
        </Flex>
    );
}
