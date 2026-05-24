"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { LuX } from "react-icons/lu";
import { Tutorial } from "@/types/tutorial";

function extractYouTubeId(url: string): string | null {
    const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];
    const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (longMatch) return longMatch[1];
    const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    return null;
}

interface TutorialPlayerProps {
    tutorial: Tutorial | null;
    onClose: () => void;
}

export function TutorialPlayer({ tutorial, onClose }: TutorialPlayerProps) {
    if (!tutorial) return null;

    const videoId = extractYouTubeId(tutorial.videoUrl);

    return (
        <Box
            position="fixed"
            top="0"
            left="0"
            w="100vw"
            h="100vh"
            bg="blackAlpha.800"
            zIndex={1000}
            display="flex"
            alignItems="center"
            justifyContent="center"
            onClick={onClose}
        >
            <Box
                bg="bg.surface"
                borderRadius="16px"
                overflow="hidden"
                w={{ base: "95vw", md: "80vw", lg: "70vw" }}
                maxW="900px"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <Flex align="center" justify="space-between" p="16px" borderBottom="1px solid" borderColor="border.default">
                    <Text fontWeight="700" fontSize="md" lineClamp={1} flex="1" mr="12px">
                        {tutorial.title}
                    </Text>
                    <Flex
                        as="button"
                        align="center"
                        justify="center"
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg="bg.muted"
                        cursor="pointer"
                        onClick={onClose}
                        flexShrink={0}
                        _hover={{ bg: "bg.emphasized" }}
                    >
                        <Icon as={LuX} boxSize="18px" />
                    </Flex>
                </Flex>

                {/* Video embed - 16:9 aspect ratio */}
                <Box position="relative" paddingTop="56.25%" bg="black">
                    {videoId ? (
                        <Box position="absolute" top="0" left="0" w="100%" h="100%">
                            <iframe
                                src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                                title={tutorial.title}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                style={{ width: "100%", height: "100%", border: "none" }}
                            />
                        </Box>
                    ) : (
                        <Flex
                            position="absolute"
                            top="0"
                            left="0"
                            w="100%"
                            h="100%"
                            align="center"
                            justify="center"
                            color="white"
                        >
                            <Text>Vídeo não disponível</Text>
                        </Flex>
                    )}
                </Box>
            </Box>
        </Box>
    );
}
