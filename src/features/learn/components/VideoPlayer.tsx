import { Box, AspectRatio } from "@chakra-ui/react";

interface VideoPlayerProps {
    url: string;
    poster?: string;
    onEnded?: () => void;
}

export function VideoPlayer({ url, poster, onEnded }: VideoPlayerProps) {
    // Simple check for YouTube URLs
    const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");

    const getYouTubeEmbedUrl = (url: string) => {
        const videoId = url.split("v=")[1]?.split("&")[0] || url.split("/").pop();
        return `https://www.youtube.com/embed/${videoId}`;
    };

    return (
        <Box borderRadius="xl" overflow="hidden" bg="black" boxShadow="lg">
            <AspectRatio ratio={16 / 9}>
                {isYouTube ? (
                    <iframe
                        src={getYouTubeEmbedUrl(url)}
                        title="Video Lesson"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ width: "100%", height: "100%" }}
                    />
                ) : (
                    <video
                        src={url}
                        poster={poster}
                        controls
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onEnded={onEnded}
                    />
                )}
            </AspectRatio>
        </Box>
    );
}
