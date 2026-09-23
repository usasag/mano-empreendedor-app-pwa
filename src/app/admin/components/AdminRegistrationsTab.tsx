"use client";

import { Badge, Box, Button, Flex, Icon, Separator, Text } from "@chakra-ui/react";
import { LuBookOpen, LuCheck, LuClock, LuStore, LuX } from "react-icons/lu";
import type { Course, CourseStatus } from "@/types/course";
import type { Store, StoreStatus } from "@/types/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { OwnerInfo } from "./shared/OwnerInfo";

type RegistrationItem = (Store & { _type: "store" }) | (Course & { _type: "course" });

interface AdminRegistrationsTabProps {
    registrations: RegistrationItem[];
    onStoreAction: (storeId: string, status: StoreStatus, comment?: string) => Promise<void>;
    onCourseAction: (courseId: string, status: CourseStatus, comment?: string) => Promise<void>;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string) => void;
}

export function AdminRegistrationsTab({ registrations, onStoreAction, onCourseAction, onRequestRejection }: AdminRegistrationsTabProps) {
    const { t } = useLanguage();

    return (
        <Box>
            <Box px={5} py={4} colorPalette="blue" bg="colorPalette.subtle" borderBottom="1px solid" borderColor="colorPalette.muted">
                <Flex align="center" gap={2}>
                    <Icon as={LuClock} color="blue.600" />
                    <Text fontWeight="700" color="colorPalette.fg">{t("admin.registrations.heading", { count: registrations.length })}</Text>
                </Flex>
                <Text fontSize="xs" color="blue.600" mt={1}>
                    {t("admin.registrations.subtitle")}
                </Text>
            </Box>

            {registrations.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.registrations.empty")}</Text>
            ) : (
                registrations.map((item, idx) => {
                    const isStore = item._type === "store";
                    const name = isStore ? (item as Store).name : (item as Course).title;
                    const goal = isStore ? (item as Store).goal : (item as Course).goal;
                    const categories = isStore ? (item as Store).categories : (item as Course).categories;
                    const owner = isStore ? (item as Store).owner : (item as Course).owner;
                    const id = isStore ? (item as Store).id : (item as Course).id;

                    return (
                        <Box key={id}>
                            <Box px={5} py={4}>
                                <Flex align="center" gap={2} mb={3}>
                                    <Icon as={isStore ? LuStore : LuBookOpen} boxSize="18px" color={isStore ? "brand.primary" : "purple.500"} />
                                    <Text fontWeight="700" fontSize="sm">{name}</Text>
                                    <Badge p={1} borderRadius="xl" colorPalette={isStore ? "blue" : "purple"} fontSize="xs">
                                        {isStore ? t("admin.registrations.typeStore") : t("admin.registrations.typeCourse")}
                                    </Badge>
                                </Flex>

                                <OwnerInfo owner={owner} />

                                <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("admin.registrations.goalLabel")}</Text>
                                    <Text fontSize="sm" mb={2}>{goal || t("admin.registrations.goalEmpty")}</Text>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("admin.registrations.categoriesLabel")}</Text>
                                    <Flex gap={1} flexWrap="wrap">
                                        {categories?.map((cat) => (
                                            <Badge key={cat} fontSize="xs" p={1} borderRadius="xl" colorPalette="gray">{cat}</Badge>
                                        ))}
                                    </Flex>
                                </Box>

                                <Flex gap={2} mt={3}>
                                    <Button
                                        size="sm"
                                        bg="green.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "green.600" }}
                                        onClick={() => (isStore ? onStoreAction(id, "draft") : onCourseAction(id, "draft"))}
                                    >
                                        <Icon as={LuCheck} /> {t("admin.registrations.approveDraft")}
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
                                        <Icon as={LuX} /> {t("admin.registrations.reject")}
                                    </Button>
                                </Flex>
                            </Box>
                            {idx < registrations.length - 1 && <Separator />}
                        </Box>
                    );
                })
            )}
        </Box>
    );
}
