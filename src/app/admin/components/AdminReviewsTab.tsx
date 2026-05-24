"use client";

import { Badge, Box, Button, Flex, Icon, Separator, Text } from "@chakra-ui/react";
import Link from "next/link";
import { LuBookOpen, LuCheck, LuEye, LuMessageCircle, LuStore, LuX } from "react-icons/lu";
import type { Course, CourseStatus } from "@/types/course";
import type { Store, StoreStatus } from "@/types/store";
import { OwnerInfo } from "./shared/OwnerInfo";

type ReviewItem = (Store & { _type: "store" }) | (Course & { _type: "course" });

interface AdminReviewsTabProps {
    reviews: ReviewItem[];
    onStoreAction: (storeId: string, status: StoreStatus, comment?: string) => Promise<void>;
    onCourseAction: (courseId: string, status: CourseStatus, comment?: string) => Promise<void>;
    onRequestRevision: (target: { id: string; type: "store" | "course" }) => void;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string) => void;
}

export function AdminReviewsTab({ reviews, onStoreAction, onCourseAction, onRequestRevision, onRequestRejection }: AdminReviewsTabProps) {
    return (
        <Box>
            <Box px={5} py={4} bg="yellow.50" borderBottom="1px solid" borderColor="yellow.100">
                <Flex align="center" gap={2}>
                    <Icon as={LuEye} color="yellow.700" />
                    <Text fontWeight="700" color="yellow.800">Revisão final ({reviews.length})</Text>
                </Flex>
                <Text fontSize="xs" color="yellow.600" mt={1}>
                    Lojas e cursos preenchidos aguardando aprovação final.
                </Text>
            </Box>

            {reviews.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhuma revisão pendente.</Text>
            ) : (
                reviews.map((item, idx) => {
                    const isStore = item._type === "store";
                    const store = isStore ? (item as Store) : null;
                    const course = !isStore ? (item as Course) : null;
                    const name = store ? store.name : course!.title;
                    const id = store ? store.id : course!.id;

                    return (
                        <Box key={id}>
                            <Box px={5} py={4}>
                                <Flex align="center" gap={2} mb={3}>
                                    <Icon as={isStore ? LuStore : LuBookOpen} boxSize="18px" color={isStore ? "brand.primary" : "purple.500"} />
                                    <Text fontWeight="700" fontSize="sm">{name}</Text>
                                    <Badge p={1} colorPalette={isStore ? "blue" : "purple"} fontSize="xs">
                                        {isStore ? "Loja" : "Curso"}
                                    </Badge>
                                </Flex>

                                <OwnerInfo owner={store?.owner || course?.owner} />

                                <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                    {store && (
                                        <>
                                            <Text fontSize="xs" color="fg.muted"><strong>Descrição:</strong> {store.description || "Não preenchida"}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>Região:</strong> {store.region || "Não informada"} | <strong>WhatsApp:</strong> {store.whatsappPhone || "Não informado"}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>Categorias:</strong> {store.categories?.join(", ") || "Nenhuma"}</Text>
                                        </>
                                    )}
                                    {course && (
                                        <>
                                            <Text fontSize="xs" color="fg.muted"><strong>Descrição:</strong> {course.description || "Não preenchida"}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>Nível:</strong> {course.level} | <strong>Módulos:</strong> {course.modules?.length || 0} | <strong>Alunos:</strong> {course.enrollmentCount || 0}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>Categorias:</strong> {course.categories?.join(", ") || "Nenhuma"}</Text>
                                        </>
                                    )}
                                </Box>

                                <Flex gap={2} mt={3} flexWrap="wrap">
                                    <Link href={isStore ? `/marketplace/${id}` : `/learn/${id}`}>
                                        <Button size="sm" variant="outline" px={4} borderRadius="xl">
                                            <Icon as={LuEye} mr={2} /> {isStore ? "Ver loja" : "Ver curso"}
                                        </Button>
                                    </Link>
                                    <Button
                                        size="sm"
                                        bg="green.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "green.600" }}
                                        onClick={() => (isStore ? onStoreAction(id, "approved") : onCourseAction(id, "approved"))}
                                    >
                                        <Icon as={LuCheck} mr={2} /> Aprovar
                                    </Button>
                                    <Button
                                        size="sm"
                                        bg="orange.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "orange.600" }}
                                        onClick={() => onRequestRevision({ id, type: isStore ? "store" : "course" })}
                                    >
                                        <Icon as={LuMessageCircle} mr={2} /> Solicitar revisão
                                    </Button>
                                    <Button
                                        size="sm"
                                        bg="red.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "red.600" }}
                                        onClick={() => onRequestRejection(id, isStore ? "store" : "course", name)}
                                    >
                                        <Icon as={LuX} mr={2} /> Rejeitar
                                    </Button>
                                </Flex>
                            </Box>
                            {idx < reviews.length - 1 && <Separator />}
                        </Box>
                    );
                })
            )}
        </Box>
    );
}
