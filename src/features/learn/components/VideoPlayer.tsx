"use client";

import { Box, AspectRatio, Flex, Text, Icon, Spinner } from "@chakra-ui/react";
import { useEffect, useRef, useState, useCallback } from "react";
import { LuCircleAlert } from "react-icons/lu";

interface VideoPlayerProps {
    url: string;
    poster?: string;
    onEnded?: () => void;
}

/**
 * Extract YouTube video ID from various URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://youtube.com/embed/VIDEO_ID
 * - https://youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID&t=30
 */
function getYouTubeVideoId(url: string): string | null {
    try {
        const urlObj = new URL(url);

        // youtube.com/watch?v=ID
        if (urlObj.hostname.includes("youtube.com") && urlObj.searchParams.has("v")) {
            return urlObj.searchParams.get("v");
        }

        // youtu.be/ID
        if (urlObj.hostname === "youtu.be") {
            return urlObj.pathname.slice(1).split("/")[0] || null;
        }

        // youtube.com/embed/ID or youtube.com/shorts/ID
        if (urlObj.hostname.includes("youtube.com")) {
            const parts = urlObj.pathname.split("/").filter(Boolean);
            if ((parts[0] === "embed" || parts[0] === "shorts") && parts[1]) {
                return parts[1];
            }
        }
    } catch {
        // Fallback: try regex for malformed URLs
        const match = url.match(/(?:v=|\/(?:embed|shorts)\/)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
    }
    return null;
}

export function VideoPlayer({ url, poster, onEnded }: VideoPlayerProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");
    const videoId = isYouTube ? getYouTubeVideoId(url) : null;

    // Listen for YouTube IFrame API postMessage events to detect video end
    const handleMessage = useCallback(
        (event: MessageEvent) => {
            if (!onEnded) return;

            // YouTube IFrame API sends messages as JSON strings
            if (typeof event.data === "string") {
                try {
                    const data = JSON.parse(event.data);
                    // YouTube player state 0 = ended
                    if (data.event === "onStateChange" && data.info === 0) {
                        onEnded();
                    }
                } catch {
                    // Not a JSON message from YouTube, ignore
                }
            }
        },
        [onEnded]
    );

    useEffect(() => {
        if (!isYouTube || !onEnded) return;

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, [isYouTube, onEnded, handleMessage]);

    const embedUrl = videoId
        ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${typeof window !== "undefined" ? window.location.origin : ""}`
        : null;

    if (isYouTube && !videoId) {
        return (
            <Box borderRadius="xl" overflow="hidden" bg="gray.900" boxShadow="lg">
                <AspectRatio ratio={16 / 9}>
                    <Flex align="center" justify="center" direction="column" gap={2}>
                        <Icon as={LuCircleAlert} boxSize="32px" color="red.400" />
                        <Text color="fg.muted" fontSize="sm">
                            URL do video invalida
                        </Text>
                    </Flex>
                </AspectRatio>
            </Box>
        );
    }

    return (
        <Box borderRadius="xl" overflow="hidden" bg="black" boxShadow="lg" position="relative">
            <AspectRatio ratio={16 / 9}>
                {isYouTube && embedUrl ? (
                    <iframe
                        ref={iframeRef}
                        src={embedUrl}
                        title="Video da Aula"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ width: "100%", height: "100%" }}
                        onLoad={() => setLoading(false)}
                        onError={() => { setLoading(false); setError(true); }}
                    />
                ) : (
                    <video
                        src={url}
                        poster={poster}
                        controls
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onEnded={onEnded}
                        onLoadedData={() => setLoading(false)}
                        onError={() => { setLoading(false); setError(true); }}
                    />
                )}
            </AspectRatio>

            {/* Loading overlay */}
            {loading && (
                <Flex
                    position="absolute"
                    inset={0}
                    align="center"
                    justify="center"
                    bg="blackAlpha.600"
                    zIndex={1}
                >
                    <Spinner size="lg" color="white" />
                </Flex>
            )}

            {/* Error overlay */}
            {error && (
                <Flex
                    position="absolute"
                    inset={0}
                    align="center"
                    justify="center"
                    direction="column"
                    gap={2}
                    bg="blackAlpha.800"
                    zIndex={1}
                >
                    <Icon as={LuCircleAlert} boxSize="32px" color="red.400" />
                    <Text color="fg.muted" fontSize="sm">
                        Erro ao carregar o video
                    </Text>
                </Flex>
            )}
        </Box>
    );
}
