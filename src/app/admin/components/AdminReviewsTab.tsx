"use client";

import { Badge, Box, Button, Flex, Icon, Separator, Text } from "@chakra-ui/react";
import Link from "next/link";
import { LuBookOpen, LuCheck, LuEye, LuMessageCircle, LuStore, LuX } from "react-icons/lu";
import type { Course, CourseStatus } from "@/types/course";
import type { Store, StoreStatus } from "@/types/store";
import { OwnerInfo } from "./shared/OwnerInfo";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

type ReviewItem = (Store & { _type: "store" }) | (Course & { _type: "course" });

interface AdminReviewsTabProps {
    reviews: ReviewItem[];
    onStoreAction: (storeId: string, status: StoreStatus, comment?: string) => Promise<void>;
    onCourseAction: (courseId: string, status: CourseStatus, comment?: string) => Promise<void>;
    onRequestRevision: (target: { id: string; type: "store" | "course" }) => void;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string) => void;
}

export function AdminReviewsTab({ reviews, onStoreAction, onCourseAction, onRequestRevision, onRequestRejection }: AdminReviewsTabProps) {
    const { t } = useLanguage();
    return (
        <Box>
            <Box px={5} py={4} colorPalette="yellow" bg="colorPalette.subtle" borderBottom="1px solid" borderColor="colorPalette.muted">
                <Flex align="center" gap={2}>
                    <Icon as={LuEye} color="fg.default" />
                    <Text fontWeight="700" color="colorPalette.fg">{t("admin.reviews.finalReviewCount", { count: reviews.length })}</Text>
                </Flex>
                <Text fontSize="xs" color="yellow.600" mt={1}>
                    {t("admin.reviews.subtitle")}
                </Text>
            </Box>

            {reviews.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.reviews.noReviews")}</Text>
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
                                        {isStore ? t("admin.reviews.typeStore") : t("admin.reviews.typeCourse")}
                                    </Badge>
                                </Flex>

                                <OwnerInfo owner={store?.owner || course?.owner} />

                                <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                    {store && (
                                        <>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.descriptionLabel")}</strong> {store.description || t("admin.reviews.notFilled")}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.regionLabel")}</strong> {store.region || t("admin.reviews.notProvidedRegion")} | <strong>{t("admin.reviews.whatsappLabel")}</strong> {store.whatsappPhone || t("admin.reviews.notProvided")}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.categoriesLabel")}</strong> {store.categories?.join(", ") || t("admin.reviews.none")}</Text>
                                        </>
                                    )}
                                    {course && (
                                        <>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.descriptionLabel")}</strong> {course.description || t("admin.reviews.notFilled")}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.levelLabel")}</strong> {course.level} | <strong>{t("admin.reviews.modulesLabel")}</strong> {course.modules?.length || 0} | <strong>{t("admin.reviews.studentsLabel")}</strong> {course.enrollmentCount || 0}</Text>
                                            <Text fontSize="xs" color="fg.muted"><strong>{t("admin.reviews.categoriesLabel")}</strong> {course.categories?.join(", ") || t("admin.reviews.none")}</Text>
                                        </>
                                    )}
                                </Box>

                                <Flex gap={2} mt={3} flexWrap="wrap">
                                    <Link href={isStore ? `/marketplace/${id}` : `/learn/${id}`}>
                                        <Button size="sm" variant="outline" px={4} borderRadius="xl">
                                            <Icon as={LuEye} /> {isStore ? t("admin.reviews.viewStore") : t("admin.reviews.viewCourse")}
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
                                        <Icon as={LuCheck} /> {t("admin.reviews.approve")}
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
                                        <Icon as={LuMessageCircle} /> {t("admin.reviews.requestRevision")}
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
                                        <Icon as={LuX} /> {t("admin.reviews.reject")}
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
