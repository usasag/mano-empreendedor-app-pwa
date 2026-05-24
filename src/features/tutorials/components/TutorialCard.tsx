"use client";

import { Box, Flex, Text, Icon, Badge } from "@chakra-ui/react";
import { LuPlay } from "react-icons/lu";
import { Tutorial } from "@/types/tutorial";

function extractYouTubeId(url: string): string | null {
    // Handle youtu.be/VIDEO_ID
    const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];
    // Handle youtube.com/watch?v=VIDEO_ID
    const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (longMatch) return longMatch[1];
    // Handle youtube.com/embed/VIDEO_ID
    const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    return null;
}

interface TutorialCardProps {
    tutorial: Tutorial;
    onClick: (tutorial: Tutorial) => void;
}

export function TutorialCard({ tutorial, onClick }: TutorialCardProps) {
    const videoId = extractYouTubeId(tutorial.videoUrl);
    const thumbnail =
        tutorial.thumbnailUrl ||
        (videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : undefined);

    return (
        <Box
            bg="bg.surface"
            borderRadius="16px"
            boxShadow="card"
            overflow="hidden"
            cursor="pointer"
            onClick={() => onClick(tutorial)}
            transition="transform 0.2s, box-shadow 0.2s"
            _hover={{ transform: "translateY(-2px)", boxShadow: "lg" }}
        >
            {/* Thumbnail area - 16:9 aspect ratio */}
            <Box position="relative" paddingTop="56.25%" bg="gray.200" overflow="hidden">
                {thumbnail && (
                    <Box position="absolute" top="0" left="0" w="100%" h="100%">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={thumbnail}
                            alt={tutorial.title}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                    </Box>
                )}
                {/* Play icon overlay */}
                <Flex
                    position="absolute"
                    top="0"
                    left="0"
                    w="100%"
                    h="100%"
                    align="center"
                    justify="center"
                    bg="blackAlpha.400"
                    opacity={0}
                    _groupHover={{ opacity: 1 }}
                    transition="opacity 0.2s"
                >
                    <Flex
                        w="48px"
                        h="48px"
                        borderRadius="full"
                        bg="white"
                        align="center"
                        justify="center"
                        boxShadow="md"
                    >
                        <Icon as={LuPlay} boxSize="24px" color="brand.primary" />
                    </Flex>
                </Flex>
                {/* Always-visible play button */}
                <Flex
                    position="absolute"
                    top="50%"
                    left="50%"
                    transform="translate(-50%, -50%)"
                    w="44px"
                    h="44px"
                    borderRadius="full"
                    bg="whiteAlpha.900"
                    align="center"
                    justify="center"
                    boxShadow="md"
                >
                    <Icon as={LuPlay} boxSize="20px" color="brand.primary" />
                </Flex>
            </Box>

            {/* Content */}
            <Box p="14px">
                <Flex gap="6px" mb="8px" align="center">
                    <Badge colorPalette="blue" variant="solid" borderRadius="full" px="8px" fontSize="xs">
                        {tutorial.category}
                    </Badge>
                    {tutorial.adminOnly && (
                        <Badge colorPalette="red" variant="outline" borderRadius="full" px="6px" fontSize="xs">
                            Admin
                        </Badge>
                    )}
                </Flex>
                <Text fontWeight="700" fontSize="sm" lineClamp={1} mb="4px">
                    {tutorial.title}
                </Text>
                <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                    {tutorial.description}
                </Text>
            </Box>
        </Box>
    );
}
