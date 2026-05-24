"use client";

import { SimpleGrid } from "@chakra-ui/react";
import { Platform } from "@/types/platform";
import { PlatformCard } from "./PlatformCard";

interface PlatformListProps {
    platforms: Platform[];
}

export function PlatformList({ platforms }: PlatformListProps) {
    return (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="14px">
            {platforms.map((platform) => (
                <PlatformCard key={platform.id} platform={platform} />
            ))}
        </SimpleGrid>
    );
}
