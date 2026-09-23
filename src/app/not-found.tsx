import Link from "next/link";
import { Box, Flex, Text, Button, Stack } from "@chakra-ui/react";

/**
 * Friendly 404. Without this file an unknown URL renders the stock Next.js
 * page: English, unstyled, and with no way back into the app.
 */
export default function NotFound() {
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
                <Text fontSize="48px" fontWeight="800" color="brand.primary" lineHeight="1" mb={2}>
                    404
                </Text>
                <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="700" color="fg.default" mb={2}>
                    Página não encontrada
                </Text>
                <Text fontSize="sm" color="fg.muted" mb={6}>
                    O endereço que você abriu não existe ou foi movido.
                </Text>

                <Stack gap={3}>
                    <Button asChild bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} w="100%">
                        <Link href="/">Ir para o início</Link>
                    </Button>
                    <Button asChild variant="outline" w="100%">
                        <Link href="/marketplace">Ver o mercado</Link>
                    </Button>
                </Stack>
            </Box>
        </Flex>
    );
}
