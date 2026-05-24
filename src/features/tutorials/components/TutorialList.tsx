"use client";

import { SimpleGrid } from "@chakra-ui/react";
import { Tutorial } from "@/types/tutorial";
import { TutorialCard } from "./TutorialCard";

interface TutorialListProps {
    tutorials: Tutorial[];
    onSelect: (tutorial: Tutorial) => void;
}

export function TutorialList({ tutorials, onSelect }: TutorialListProps) {
    return (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="14px">
            {tutorials.map((tutorial) => (
                <TutorialCard
                    key={tutorial.id}
                    tutorial={tutorial}
                    onClick={onSelect}
                />
            ))}
        </SimpleGrid>
    );
}
