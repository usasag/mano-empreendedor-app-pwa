"use client";

import { Box, Flex, Text, Icon, Input, Button, Spinner } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuUser,
    LuStore,
    LuBookOpen,
    LuLogOut,
    LuChevronRight,
    LuMapPin,
    LuPencil,
    LuCheck,
    LuX,
    LuShieldCheck,
    LuShoppingCart,
    LuShoppingBag,
    LuCircleHelp,
    LuFileText,
    LuLifeBuoy,
    LuBell,
    LuHistory,
    LuSparkles,
    LuLanguages,
    LuSmartphone,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { updateProfile } from "firebase/auth";
import { updateUserProfile } from "@/features/users/services";
import { uploadToR2 } from "@/lib/storage/r2";
import { compressImageFile } from "@/lib/images/compress";
import { compressionFor, IMAGE_SPECS } from "@/lib/images/specs";
import { USER_REGION_OPTIONS, USER_SELECTABLE_REGIONS_SET, regionHasNucleos, getUserSelectableNucleosByRegion, INTEREST_OPTIONS } from "@/lib/constants";
import { toaster } from "@/components/ui/toaster";
import type { UDVRegion, UserInterest } from "@/types";
import { getUserEnrollments } from "@/features/learn/services";
import { PurchaseHistory } from "@/features/purchases/components/PurchaseHistory";
import Link from "next/link";
import { createLogger } from "@/lib/logger";
import Image from "next/image";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogHeader,
    DialogRoot,
    DialogTitle,
} from "@/components/ui/dialog";
import { getTourState } from "@/components/onboarding/OnboardingTour";
import { useTourStore } from "@/components/onboarding/tour-store";
import {
    BUYER_TOUR_ID,
    INSTRUCTOR_TOUR_ID,
    VENDOR_TOUR_ID,
    buyerTourSteps,
    instructorTourSteps,
    vendorTourSteps,
} from "@/components/onboarding/tour-definitions";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { type AppLocale, normalizeLocale } from "@/lib/i18n/messages";
import { focusRingStyle } from "@/lib/accessibility";

const log = createLogger("profile");

const MotionBox = motion.create(Box);

interface MenuItemProps {
    icon: React.ElementType;
    label: string;
    desc: string;
    color: string;
    onClick?: () => void;
    href?: string;
}

interface ManualTourOption {
    id: string;
    interest: UserInterest;
    label: string;
    description: string;
    stepsCount: number;
    steps: typeof vendorTourSteps;
}

const INTEREST_INFO_MAP: Record<UserInterest, { icon: typeof LuStore; color: string }> = {
    vendedor: { icon: LuStore, color: "#F59E0B" },
    comprador: { icon: LuShoppingCart, color: "#3B82F6" },
    instrutor: { icon: LuBookOpen, color: "#8B5CF6" },
};

function MenuItem({ icon, label, desc, color, onClick, href }: MenuItemProps) {
    const content = (
        <Flex
            as={href ? "div" : "button"}
            w="100%"
            align="center"
            gap="14px"
            px="16px"
            py="14px"
            borderRadius="16px"
            bg="bg.surface"
            cursor="pointer"
            transition="all 0.15s"
            _hover={{ bg: "bg.panel" }}
            onClick={onClick}
            textAlign="left"
            aria-label={label}
        >
            <Flex
                w="44px"
                h="44px"
                borderRadius="14px"
                bg={`${color}12`}
                align="center"
                justify="center"
                flexShrink={0}
            >
                <Icon as={icon} boxSize="22px" color={color} aria-hidden="true" />
            </Flex>
            <Box flex="1">
                <Text fontWeight="600" fontSize="sm" color="fg.default">
                    {label}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                    {desc}
                </Text>
            </Box>
            <Icon as={LuChevronRight} boxSize="20px" color="fg.muted" aria-hidden="true" />
        </Flex>
    );

    if (href) {
        return <Link href={href}>{content}</Link>;
    }

    return content;
}

export default function ProfilePage() {
    const { user, profile, signOut } = useAuthStore();
    const { locale, setLocale, t } = useLanguage();
    const router = useRouter();

    const [mounted, setMounted] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [historyExpanded, setHistoryExpanded] = useState(false);
    const [tutorialsOpen, setTutorialsOpen] = useState(false);
    const startGlobalTour = useTourStore((s) => s.startTour);
    const [languageOpen, setLanguageOpen] = useState(false);
    const [selectedLocale, setSelectedLocale] = useState<AppLocale>(locale);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    // Edit form state
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editRegion, setEditRegion] = useState<UDVRegion>("1ª Região");
    const [editNucleo, setEditNucleo] = useState("");
    const [editInterests, setEditInterests] = useState<UserInterest[]>([]);

    // Real stats
    const [enrollmentCount, setEnrollmentCount] = useState(0);
    
    // Check if user has any transaction history (is buyer or seller)
    const showHistory = mounted && profile && (
        profile.role === "vendedor" || 
        profile.role === "instrutor" || 
        profile.role === "administrador" ||
        profile.interests?.includes("vendedor") ||
        profile.interests?.includes("instrutor") ||
        profile.interests?.includes("comprador")
    );

    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 0);
        return () => clearTimeout(timer);
    }, []);

    // Fetch real enrollment count
    useEffect(() => {
        if (!user) return;
        getUserEnrollments(user.uid)
            .then((enrollments) => setEnrollmentCount(enrollments.length))
            .catch((err) => log.error("Failed to fetch enrollments:", err));
    }, [user]);

    useEffect(() => {
        if (profile) {
            setEditName(profile.displayName || "");
            setEditPhone(profile.phone || "");
            setEditRegion((USER_SELECTABLE_REGIONS_SET.has(profile.region as UDVRegion) ? profile.region : "1ª Região") as UDVRegion);
            setEditNucleo(profile.nucleo_local || "");
            setEditInterests(profile.interests || []);
        }
    }, [profile]);

    useEffect(() => {
        setSelectedLocale(normalizeLocale(profile?.languagePreference || locale));
    }, [profile?.languagePreference, locale]);

    const handleSignOut = async () => {
        await signOut();
        router.push("/login");
    };

    const handleStartEdit = () => {
        if (profile) {
            setEditName(profile.displayName || "");
            setEditPhone(profile.phone || "");
            setEditRegion((USER_SELECTABLE_REGIONS_SET.has(profile.region as UDVRegion) ? profile.region : "1ª Região") as UDVRegion);
            setEditNucleo(profile.nucleo_local || "");
            setEditInterests(profile.interests || []);
        }
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
    };

    const toggleInterest = (interest: UserInterest) => {
        setEditInterests((prev) =>
            prev.includes(interest)
                ? prev.filter((i) => i !== interest)
                : [...prev, interest]
        );
    };

    const handleSaveProfile = async () => {
        if (!user) return;
        setSaving(true);
        try {
            await updateProfile(user, { displayName: editName });

            // Check if adding instructor interest (capability is additive via interests)
            const hadInstructorBefore = profile?.interests?.includes("instrutor");
            const hasInstructorNow = editInterests.includes("instrutor");
            const shouldBecomeInstructor = !hadInstructorBefore && hasInstructorNow;
            void shouldBecomeInstructor;

            await updateUserProfile(user.uid, {
                displayName: editName,
                phone: editPhone,
                region: editRegion,
                nucleo_local: regionHasNucleos(editRegion) ? editNucleo : "",
                interests: editInterests,
            });

            useAuthStore.setState((state) => ({
                profile: state.profile
                    ? {
                          ...state.profile,
                          displayName: editName,
                          phone: editPhone,
                          region: editRegion,
                          nucleo_local: regionHasNucleos(editRegion) ? editNucleo : "",
                          interests: editInterests,
                      }
                    : null,
            }));

            setIsEditing(false);

            // If user just added "vendedor" interest and didn't have it before
            const hadSellerBefore = profile?.interests?.includes("vendedor");
            const hasSellerNow = editInterests.includes("vendedor");

            // If user just added "instrutor" interest - redirect to my-courses
            if (shouldBecomeInstructor) {
                toaster.success({
                    title: t("profilePage.profileUpdatedTitle"),
                    description: t("profilePage.instructorRedirect"),
                });
                router.push("/my-courses");
            } else if (!hadSellerBefore && hasSellerNow) {
                // If user just added "vendedor" interest - redirect to my-store
                toaster.success({
                    title: t("profilePage.profileUpdatedTitle"),
                    description: t("profilePage.sellerRedirect"),
                });
                router.push("/my-store");
            } else {
                toaster.success({ title: t("profilePage.profileUpdatedSuccess") });
            }
        } catch (err) {
            log.error("Failed to update profile:", err);
            toaster.error({ title: t("profilePage.profileUpdatedError") });
        } finally {
            setSaving(false);
        }
    };

    const handleProfilePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        const isImage = file.type.startsWith("image/");
        // Phone photos are often 3–8 MB; they are compressed before upload anyway.
        const maxBytes = 20 * 1024 * 1024;

        if (!isImage) {
            toaster.error({ title: "Selecione uma imagem válida." });
            return;
        }

        if (file.size > maxBytes) {
            toaster.error({ title: "A imagem deve ter no máximo 20 MB." });
            return;
        }

        setUploadingPhoto(true);
        try {
            const compressed = await compressImageFile(file, compressionFor("profilePhoto"));
            const { url: photoURL } = await uploadToR2(compressed, `users/${user.uid}`);

            await updateProfile(user, { photoURL });
            await updateUserProfile(user.uid, { photoURL });

            useAuthStore.setState((state) => ({
                profile: state.profile
                    ? {
                          ...state.profile,
                          photoURL,
                      }
                    : null,
            }));

            toaster.success({ title: "Foto de perfil atualizada!" });
        } catch (err) {
            log.error("Failed to upload profile photo:", err);
            toaster.error({ title: "Não foi possível atualizar a foto de perfil." });
        } finally {
            setUploadingPhoto(false);
            event.target.value = "";
        }
    };

    const displayName = mounted
        ? profile?.displayName || user?.displayName || t("profilePage.userFallback")
        : t("profilePage.userFallback");
    const displayEmail = mounted ? user?.email || "email@exemplo.com" : "email@exemplo.com";
    const photoURL = mounted ? user?.photoURL : null;
    const regionText = mounted ? profile?.region : null;
    const nucleoText = mounted ? profile?.nucleo_local : null;
    const regionDesc = mounted
        ? (profile?.region ? `${profile.region}${nucleoText ? ` - ${nucleoText}` : ""}` : t("profilePage.configureLocation"))
        : t("profilePage.configureLocation");
    const roleText = mounted ? profile?.role : null;

    const tutorialOptions: ManualTourOption[] = (() => {
        if (!profile) return [];

        const options: ManualTourOption[] = [];
        const isSeller =
            profile.role === "vendedor"
            || profile.role === "administrador"
            || profile.interests?.includes("vendedor");
        const isInstructor =
            profile.role === "instrutor"
            || profile.role === "administrador"
            || profile.interests?.includes("instrutor");
        const isBuyer = profile.interests?.includes("comprador");

        if (isSeller) {
            options.push({
                id: VENDOR_TOUR_ID,
                interest: "vendedor",
                label: t("profilePage.vendorTourLabel"),
                description: t("profilePage.vendorTourDescription"),
                stepsCount: vendorTourSteps.length,
                steps: vendorTourSteps,
            });
        }

        if (isBuyer) {
            options.push({
                id: BUYER_TOUR_ID,
                interest: "comprador",
                label: t("profilePage.buyerTourLabel"),
                description: t("profilePage.buyerTourDescription"),
                stepsCount: buyerTourSteps.length,
                steps: buyerTourSteps,
            });
        }

        if (isInstructor) {
            options.push({
                id: INSTRUCTOR_TOUR_ID,
                interest: "instrutor",
                label: t("profilePage.instructorTourLabel"),
                description: t("profilePage.instructorTourDescription"),
                stepsCount: instructorTourSteps.length,
                steps: instructorTourSteps,
            });
        }

        return options;
    })();

    const openTutorials = () => {
        setTutorialsOpen(true);
    };

    const startManualTour = (option: ManualTourOption) => {
        setTutorialsOpen(false);
        startGlobalTour(option.id, option.steps);
    };

    const saveLanguagePreference = async () => {
        if (!user) return;
        try {
            await updateUserProfile(user.uid, {
                languagePreference: selectedLocale,
            });

            setLocale(selectedLocale);
            useAuthStore.setState((state) => ({
                profile: state.profile
                    ? {
                          ...state.profile,
                          languagePreference: selectedLocale,
                      }
                    : null,
            }));

            setLanguageOpen(false);
            toaster.success({ title: t("profile.languageSaved") });
        } catch (err) {
            log.error("Failed to save language preference:", err);
            toaster.error({ title: t("profile.languageSaveError") });
        }
    };

    return (
        <Box as="section" aria-label="Perfil do usuario">
            {/* Profile Header */}
            <Box
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb="60px"
                color="white"
                position="relative"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" justify="space-between" mb="20px">
                    <Text as="h1" fontSize="xl" fontWeight="800">
                        {t("profilePage.title")}
                    </Text>
                    {!isEditing ? (
                        <Box
                            as="button"
                            p="8px"
                            borderRadius="12px"
                            bg="rgba(255,255,255,0.15)"
                            cursor="pointer"
                            _hover={{ bg: "rgba(255,255,255,0.25)" }}
                            aria-label="Editar perfil"
                            onClick={handleStartEdit}
                        >
                            <Icon as={LuPencil} boxSize="20px" aria-hidden="true" />
                        </Box>
                    ) : (
                        <Flex gap={2}>
                            <Box
                                as="button"
                                p="8px"
                                borderRadius="12px"
                                bg="rgba(255,255,255,0.15)"
                                cursor="pointer"
                                _hover={{ bg: "rgba(255,255,255,0.25)" }}
                                aria-label={t("profilePage.cancel")}
                                onClick={handleCancelEdit}
                            >
                                <Icon as={LuX} boxSize="20px" aria-hidden="true" />
                            </Box>
                            <Box
                                as="button"
                                p="8px"
                                borderRadius="12px"
                                bg="rgba(255,255,255,0.3)"
                                cursor="pointer"
                                _hover={{ bg: "rgba(255,255,255,0.4)" }}
                                aria-label={t("profilePage.save")}
                                onClick={handleSaveProfile}
                            >
                                {saving ? (
                                    <Spinner size="sm" color="white" />
                                ) : (
                                    <Icon as={LuCheck} boxSize="20px" aria-hidden="true" />
                                )}
                            </Box>
                        </Flex>
                    )}
                </Flex>

                <Flex align="center" gap="16px">
                    <Box position="relative">
                        <Flex
                            w="64px"
                            h="64px"
                            borderRadius="20px"
                            bg="rgba(255,255,255,0.2)"
                            align="center"
                            justify="center"
                            border="2px solid rgba(255,255,255,0.3)"
                            overflow="hidden"
                            position="relative"
                        >
                            {photoURL ? (
                                <Image
                                    src={photoURL}
                                    alt={`Foto de ${displayName}`}
                                    fill
                                    sizes="64px"
                                    style={{
                                        borderRadius: "18px",
                                        objectFit: "cover",
                                    }}
                                />
                            ) : (
                                <Icon as={LuUser} boxSize="32px" opacity={0.8} aria-hidden="true" />
                            )}
                        </Flex>

                        <label htmlFor="profile-photo-input">
                            <Flex
                                as="span"
                                position="absolute"
                                right="-6px"
                                bottom="-6px"
                                w="36px"
                                h="36px"
                                borderRadius="full"
                                bg="white"
                                color="#2563EB"
                                align="center"
                                justify="center"
                                border="2px solid rgba(0,0,0,0.1)"
                                cursor={uploadingPhoto ? "not-allowed" : "pointer"}
                                opacity={uploadingPhoto ? 0.7 : 1}
                                pointerEvents={uploadingPhoto ? "none" : "auto"}
                                boxShadow="sm"
                            >
                                {uploadingPhoto ? (
                                    <Spinner size="xs" color="#2563EB" />
                                ) : (
                                    <Icon as={LuPencil} boxSize="16px" />
                                )}
                            </Flex>
                        </label>

                        <Input
                            id="profile-photo-input"
                            type="file"
                            accept="image/*"
                            display="none"
                            onChange={handleProfilePhotoChange}
                            disabled={uploadingPhoto}
                        />
                    </Box>

                    <Box>
                        <Text fontWeight="700" fontSize="lg">
                            {displayName}
                        </Text>
                        <Text fontSize="sm" opacity={0.8}>
                            {displayEmail}
                        </Text>
                        {regionText && (
                            <Flex align="center" gap="4px" mt="4px">
                                <Icon as={LuMapPin} boxSize="14px" opacity={0.7} aria-hidden="true" />
                                <Text fontSize="xs" opacity={0.7}>
                                    {regionText}
                                    {nucleoText ? ` - ${nucleoText}` : ""}
                                </Text>
                            </Flex>
                        )}
                        {roleText && roleText !== "membro" && (
                            <Flex align="center" gap="4px" mt="2px">
                                <Icon as={LuShieldCheck} boxSize="14px" opacity={0.7} aria-hidden="true" />
                                <Text fontSize="xs" opacity={0.7} textTransform="capitalize">
                                    {roleText}
                                </Text>
                            </Flex>
                        )}
                        <Text fontSize="xs" opacity={0.7} mt="4px">
                            {t("images.profileHint", {
                                ratio: IMAGE_SPECS.profilePhoto.ratioLabel,
                                idealW: IMAGE_SPECS.profilePhoto.ideal.width,
                                idealH: IMAGE_SPECS.profilePhoto.ideal.height,
                            })}
                        </Text>
                    </Box>
                </Flex>
            </Box>

            {/* Edit Form (inline) */}
            {isEditing && mounted && (
                <Box px={{ base: "16px", md: "40px" }} mt="-28px" position="relative" zIndex={2}>
                    <MotionBox
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="2xl"
                        boxShadow="xl"
                        overflow="hidden"
                    >
                        {/* Gradient header */}
                        <Box
                            bg="linear-gradient(135deg, #14B8A6 0%, #3B82F6 100%)"
                            px="6"
                            pt="6"
                            pb="5"
                        >
                            <Flex align="center" gap="3">
                                <Flex
                                    w="40px"
                                    h="40px"
                                    borderRadius="full"
                                    bg="whiteAlpha.200"
                                    align="center"
                                    justify="center"
                                >
                                    <Icon as={LuPencil} boxSize="20px" color="white" />
                                </Flex>
                                <Box>
                                    <Text fontWeight="700" fontSize="lg" color="white">
                                        {t("profilePage.editTitle")}
                                    </Text>
                                    <Text fontSize="xs" color="whiteAlpha.800">
                                        Atualize suas informações pessoais
                                    </Text>
                                </Box>
                            </Flex>
                        </Box>

                        <Box p="5">
                            <Flex direction="column" gap={4}>
                                <Box>
                                    <Flex align="center" gap="2" mb="2">
                                        <Icon as={LuUser} boxSize="14px" color="brand.primary" />
                                        <Text fontSize="xs" fontWeight="600" color="fg.default">
                                            {t("profilePage.nameLabel")}
                                        </Text>
                                    </Flex>
                                    <Input
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        placeholder={t("profilePage.namePlaceholder")}
                                        borderRadius="xl"
                                        px="4"
                                        py="3"
                                        bg="bg.subtle"
                                        border="1px solid"
                                        borderColor="border.default"
                                        _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                    />
                                </Box>

                                <Box>
                                    <Flex align="center" gap="2" mb="2">
                                        <Icon as={LuSmartphone} boxSize="14px" color="brand.primary" />
                                        <Text fontSize="xs" fontWeight="600" color="fg.default">
                                            {t("profilePage.phoneLabel")}
                                        </Text>
                                    </Flex>
                                    <Input
                                        value={editPhone}
                                        onChange={(e) => setEditPhone(e.target.value)}
                                        placeholder={t("profilePage.phonePlaceholder")}
                                        borderRadius="xl"
                                        px="4"
                                        py="3"
                                        bg="bg.subtle"
                                        border="1px solid"
                                        borderColor="border.default"
                                        _focus={{ borderColor: "brand.primary", bg: "bg.surface" }}
                                    />
                                </Box>

                                <Flex gap="4" direction={{ base: "column", sm: "row" }}>
                                    <Box flex="1">
                                        <Flex align="center" gap="2" mb="2">
                                            <Icon as={LuMapPin} boxSize="14px" color="brand.primary" />
                                            <Text fontSize="xs" fontWeight="600" color="fg.default">
                                                {t("profilePage.regionLabel")}
                                            </Text>
                                        </Flex>
                                        <NativeSelectRoot size="sm">
                                        <NativeSelectField
                                            value={editRegion}
                                            onChange={(e) => {
                                                setEditRegion(e.currentTarget.value as UDVRegion);
                                                setEditNucleo("");
                                            }}
                                        >
                                            {USER_REGION_OPTIONS.map((r) => (
                                                <option key={r} value={r}>
                                                    {r}
                                                </option>
                                            ))}
                                        </NativeSelectField>
                                        </NativeSelectRoot>
                                    </Box>

                                    {/* A região sem núcleos também dispensa o rótulo. */}
                                    {(!editRegion || regionHasNucleos(editRegion)) && (
                                    <Box flex="1">
                                        <Flex align="center" gap="2" mb="2">
                                            <Icon as={LuMapPin} boxSize="14px" color="brand.primary" />
                                            <Text fontSize="xs" fontWeight="600" color="fg.default">
                                                {t("profilePage.nucleoLabel")}
                                            </Text>
                                        </Flex>
                                        <NativeSelectRoot size="sm">
                                        <NativeSelectField
                                            value={editNucleo}
                                            onChange={(e) => setEditNucleo(e.currentTarget.value)}
                                        >
                                            <option value="">{t("profilePage.selectNucleo")}</option>
                                            {getUserSelectableNucleosByRegion(editRegion).map((n) => (
                                                <option key={n} value={n}>
                                                    {n}
                                                </option>
                                            ))}
                                        </NativeSelectField>
                                        </NativeSelectRoot>
                                    </Box>
                                    )}
                                </Flex>

                                <Box>
                                    <Flex align="center" gap="2" mb="2">
                                        <Icon as={LuSparkles} boxSize="14px" color="brand.primary" />
                                        <Text fontSize="xs" fontWeight="600" color="fg.default">
                                            {t("profilePage.participationLabel")}
                                        </Text>
                                    </Flex>
                                    <Flex gap="8px" flexWrap="wrap">
                                        {INTEREST_OPTIONS.map((opt) => (
                                            <Box
                                                key={opt.value}
                                                as="button"
                                                onClick={(e: React.MouseEvent) => { e.preventDefault(); toggleInterest(opt.value); }}
                                                aria-pressed={editInterests.includes(opt.value)}
                                                px="16px"
                                                py="8px"
                                                borderRadius="full"
                                                bg={editInterests.includes(opt.value) ? "brand.primary" : "bg.subtle"}
                                                color={editInterests.includes(opt.value) ? "white" : "fg.muted"}
                                                border="1.5px solid"
                                                borderColor={editInterests.includes(opt.value) ? "brand.primary" : "border.default"}
                                                fontWeight="600"
                                                fontSize="xs"
                                                cursor="pointer"
                                                transition="all 0.2s"
                                                _hover={{ borderColor: "brand.primary" }}
                                                {...focusRingStyle}
                                            >
                                                {opt.label}
                                            </Box>
                                        ))}
                                    </Flex>
                                </Box>

                                <Flex gap={3} mt={2}>
                                    <Button
                                        flex="1"
                                        variant="outline"
                                        borderRadius="xl"
                                        onClick={handleCancelEdit}
                                    >
                                        {t("profilePage.cancel")}
                                    </Button>
                                    <Button
                                        flex="2"
                                        bg="brand.primary"
                                        color="white"
                                        _hover={{ bg: "brand.primary.dark" }}
                                        borderRadius="xl"
                                        onClick={handleSaveProfile}
                                        loading={saving}
                                        loadingText={t("profilePage.saving")}
                                    >
                                        <Icon as={LuCheck} mr="2" />
                                        {t("profilePage.save")}
                                    </Button>
                                </Flex>
                            </Flex>
                        </Box>
                    </MotionBox>
                </Box>
            )}

            {/* Stats Cards */}
            <Box px={{ base: "16px", md: "40px" }} mt={isEditing ? "12px" : "-28px"} position="relative" zIndex={1}>
                <Box
                    bg="bg.surface"
                    borderRadius="20px"
                    boxShadow="card"
                    p="16px"
                    role="region"
                    aria-label={t("profilePage.statsLabel")}
                >
                    <Flex justify="space-around">
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuStore} boxSize="24px" color="brand.primary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">-</Text>
                            <Text fontSize="xs" color="fg.muted">{t("profilePage.purchases")}</Text>
                        </Flex>
                        <Box w="1px" bg="border.default" aria-hidden="true" />
                        <Flex direction="column" align="center" gap="4px">
                            <Icon as={LuBookOpen} boxSize="24px" color="brand.secondary" aria-hidden="true" />
                            <Text fontWeight="800" fontSize="lg" color="fg.default">{enrollmentCount}</Text>
                            <Text fontSize="xs" color="fg.muted">{t("profilePage.courses")}</Text>
                        </Flex>
                        {mounted && profile && (profile.role === "vendedor" || profile.role === "administrador" || profile.interests?.includes("vendedor")) && (
                            <>
                                <Box w="1px" bg="border.default" aria-hidden="true" />
                                <Flex direction="column" align="center" gap="4px">
                                    <Icon as={LuShoppingBag} boxSize="24px" color="#10B981" aria-hidden="true" />
                                    <Text fontWeight="800" fontSize="lg" color="fg.default">{profile.storesCount || 0}</Text>
                                    <Text fontSize="xs" color="fg.muted">{t("profilePage.stores")}</Text>
                                </Flex>
                            </>
                        )}
                    </Flex>
                </Box>
            </Box>

            {/* Menu Items */}
            <Box px={{ base: "16px", md: "40px" }} mt="20px" pb="32px">
                <Box>
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        {t("profilePage.sectionAccount")}
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuUser}
                                label={t("profilePage.personalData")}
                                desc={t("profilePage.personalDataDesc")}
                                color="#3B82F6"
                                onClick={handleStartEdit}
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuMapPin}
                                label={t("profilePage.regionAndNucleo")}
                                desc={regionDesc}
                                color="#14B8A6"
                                onClick={handleStartEdit}
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuShoppingCart}
                                label={t("profilePage.myCart")}
                                desc={t("profilePage.myCartDesc")}
                                color="#F59E0B"
                                href="/cart"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuBell}
                                label={t("profilePage.notifications")}
                                desc={t("profilePage.notificationsDesc")}
                                color="#8B5CF6"
                                href="/profile/notifications"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuLanguages}
                                label={t("profile.languageLabel")}
                                desc={t("profile.languageDesc")}
                                color="#0EA5E9"
                                onClick={() => setLanguageOpen(true)}
                            />
                        </Box>
                        {tutorialOptions.length > 0 && (
                            <Box role="listitem">
                                <MenuItem
                                    icon={LuSparkles}
                                    label={t("profilePage.tutorials")}
                                    desc={t("profilePage.tutorialsDesc")}
                                    color="#6366F1"
                                    onClick={openTutorials}
                                />
                            </Box>
                        )}
                    </Flex>
                </Box>

                {mounted && (profile?.role === "vendedor" || profile?.role === "administrador" || profile?.interests?.includes("vendedor") || profile?.role === "instrutor" || profile?.interests?.includes("instrutor")) && (
                    <Box mt="20px">
                        <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                            {t("profilePage.sectionMySpaces")}
                        </Text>
                        <Flex direction="column" gap="6px" role="list">
                            {mounted && (profile?.role === "vendedor" || profile?.role === "administrador" || profile?.interests?.includes("vendedor")) && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuStore}
                                        label={t("profilePage.myStores")}
                                        desc={t("profilePage.myStoresDesc")}
                                        color="#10B981"
                                        href="/my-store"
                                    />
                                </Box>
                            )}
                            {mounted && (profile?.role === "instrutor" || profile?.role === "administrador" || profile?.interests?.includes("instrutor")) && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuBookOpen}
                                        label={t("profilePage.myCourses")}
                                        desc={t("profilePage.myCoursesDesc")}
                                        color="#8B5CF6"
                                        href="/my-courses"
                                    />
                                </Box>
                            )}
                            {mounted && profile?.role === "administrador" && (
                                <Box role="listitem">
                                    <MenuItem
                                        icon={LuShieldCheck}
                                        label={t("profilePage.adminPanel")}
                                        desc={t("profilePage.adminPanelDesc")}
                                        color="#EF4444"
                                        href="/admin"
                                    />
                                </Box>
                            )}
                        </Flex>
                    </Box>
                )}

                {showHistory && (
                    <Box mt="20px">
                        <Box
                            bg="bg.surface"
                            border="1px solid"
                            borderColor="border.default"
                            borderRadius="16px"
                            overflow="hidden"
                            cursor="pointer"
                            onClick={() => setHistoryExpanded(!historyExpanded)}
                            _hover={{ borderColor: "brand.primary/40" }}
                            transition="all 0.15s"
                        >
                            <Flex align="center" gap="14px" px="16px" py="14px">
                                <Flex
                                    w="44px"
                                    h="44px"
                                    borderRadius="14px"
                                    bg="#8B5CF612"
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                >
                                    <Icon as={LuHistory} boxSize="22px" color="#8B5CF6" />
                                </Flex>
                                <Box flex="1">
                                    <Text fontWeight="600" fontSize="sm" color="fg.default">
                                        {t("profilePage.transactionHistory")}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {t("profilePage.historyImpactMessage")}
                                    </Text>
                                </Box>
                                <Icon
                                    as={LuChevronRight}
                                    boxSize="20px"
                                    color="fg.muted"
                                    transform={historyExpanded ? "rotate(90deg)" : "rotate(0deg)"}
                                    transition="transform 0.2s"
                                />
                            </Flex>
                            {historyExpanded && (
                                <Box px="16px" pb="16px" borderTop="1px solid" borderColor="border.default" pt="12px">
                                    <PurchaseHistory />
                                </Box>
                            )}
                        </Box>
                    </Box>
                )}

                <Box mt="20px">
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        {t("profilePage.sectionActions")}
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuLogOut}
                                label={t("profilePage.signOut")}
                                desc={t("profilePage.signOutDesc")}
                                color="#EF4444"
                                onClick={handleSignOut}
                            />
                        </Box>
                    </Flex>
                </Box>

                <Box mt="20px">
                    <Text as="h2" fontSize="xs" fontWeight="600" color="fg.muted" textTransform="uppercase" mb="10px" ml="4px">
                        {t("profilePage.sectionSupport")}
                    </Text>
                    <Flex direction="column" gap="6px" role="list">
                        <Box role="listitem">
                            <MenuItem
                                icon={LuLifeBuoy}
                                label={t("profilePage.ticketsCenter")}
                                desc={t("profilePage.ticketsCenterDesc")}
                                color="#0EA5E9"
                                href="/tickets"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuCircleHelp}
                                label={t("profilePage.faq")}
                                desc={t("profilePage.faqDesc")}
                                color="#8B5CF6"
                                href="/faq"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuFileText}
                                label={t("profilePage.terms")}
                                desc={t("profilePage.termsDesc")}
                                color="#3B82F6"
                                href="/termos"
                            />
                        </Box>
                        <Box role="listitem">
                            <MenuItem
                                icon={LuShieldCheck}
                                label={t("profilePage.privacy")}
                                desc={t("profilePage.privacyDesc")}
                                color="#14B8A6"
                                href="/privacidade"
                            />
                        </Box>
                    </Flex>
                </Box>
            </Box>

            <DialogRoot open={tutorialsOpen} onOpenChange={(e) => setTutorialsOpen(e.open)} placement="center">
                <DialogContent borderRadius="2xl" boxShadow="2xl" overflow="hidden" maxW="md">
                    {/* Gradient header */}
                    <Box
                        bg="linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)"
                        px="6"
                        pt="8"
                        pb="6"
                        textAlign="center"
                    >
                        <Flex
                            w="56px"
                            h="56px"
                            borderRadius="full"
                            bg="whiteAlpha.200"
                            align="center"
                            justify="center"
                            mx="auto"
                            mb="3"
                        >
                            <Icon as={LuSparkles} boxSize="28px" color="white" />
                        </Flex>
                        <Text fontSize="xl" fontWeight="800" color="white">
                            {t("profilePage.tutorialsModalTitle")}
                        </Text>
                        <Text fontSize="sm" color="whiteAlpha.800" mt="2" maxW="320px" mx="auto">
                            {t("profilePage.tutorialsModalDescription")}
                        </Text>
                    </Box>
                    <DialogCloseTrigger />
                    <DialogBody px="5" pb="6" pt="5">
                        <Flex direction="column" gap="3">
                            {tutorialOptions.map((option) => {
                                const state = getTourState(option.id);
                                const isDone = state?.completed && !state?.skipped;
                                const statusText = !state
                                    ? t("profilePage.statusNotStarted")
                                    : state.skipped
                                        ? t("profilePage.statusSkipped")
                                        : t("profilePage.statusDone");
                                const statusColor = isDone ? "green.500" : state?.skipped ? "orange.500" : "fg.muted";

                                const tourInfo = INTEREST_INFO_MAP[option.interest];

                                return (
                                    <Flex
                                        key={option.id}
                                        border="1px solid"
                                        borderColor="border.default"
                                        borderRadius="16px"
                                        p="4"
                                        align="center"
                                        gap="4"
                                        _hover={{ bg: "bg.muted", borderColor: "brand.primary/30" }}
                                        transition="all 0.15s"
                                    >
                                        <Flex
                                            w="44px"
                                            h="44px"
                                            borderRadius="12px"
                                            bg={`${tourInfo?.color || "#3B82F6"}15`}
                                            align="center"
                                            justify="center"
                                            flexShrink={0}
                                        >
                                            <Icon as={tourInfo?.icon || LuSparkles} boxSize="22px" color={tourInfo?.color || "brand.primary"} />
                                        </Flex>
                                        <Box flex="1" minW={0}>
                                            <Text fontSize="sm" fontWeight="700" color="fg.default">
                                                {option.label}
                                            </Text>
                                            <Text fontSize="xs" color="fg.muted">
                                                {option.description}
                                            </Text>
                                            <Flex align="center" gap="2" mt="1">
                                                <Box w="6px" h="6px" borderRadius="full" bg={statusColor} />
                                                <Text fontSize="xs" color={statusColor} fontWeight="500">
                                                    {option.stepsCount} {t("profilePage.stepsLabel")} · {statusText}
                                                </Text>
                                            </Flex>
                                        </Box>
                                        <Button
                                            size="sm"
                                            bg="brand.primary"
                                            color="white"
                                            onClick={() => startManualTour(option)}
                                            px="5"
                                            borderRadius="full"
                                            _hover={{ bg: "brand.primary.dark" }}
                                            flexShrink={0}
                                        >
                                            {isDone ? t("profilePage.redo") || "Refazer" : t("profilePage.start")}
                                        </Button>
                                    </Flex>
                                );
                            })}
                        </Flex>
                    </DialogBody>
                </DialogContent>
            </DialogRoot>

            <DialogRoot open={languageOpen} onOpenChange={(e) => setLanguageOpen(e.open)} placement="center">
                <DialogContent borderRadius="2xl" boxShadow="2xl" overflow="hidden" maxW="sm">
                    {/* Gradient header */}
                    <Box
                        bg="linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)"
                        px="6"
                        pt="7"
                        pb="5"
                        textAlign="center"
                    >
                        <Flex
                            w="52px"
                            h="52px"
                            borderRadius="full"
                            bg="whiteAlpha.200"
                            align="center"
                            justify="center"
                            mx="auto"
                            mb="3"
                        >
                            <Icon as={LuLanguages} boxSize="26px" color="white" />
                        </Flex>
                        <Text fontSize="lg" fontWeight="800" color="white">
                            {t("profile.languageDialogTitle")}
                        </Text>
                        <Text fontSize="sm" color="whiteAlpha.800" mt="1">
                            {t("profile.languageDialogDescription")}
                        </Text>
                    </Box>
                    <DialogCloseTrigger />
                    <DialogBody px="5" pb="6" pt="5">
                        {profile?.outsideBrazil && (
                            <Box bg="blue.500/10" border="1px solid" borderColor="blue.500/20" borderRadius="xl" p="3" mb="4">
                                <Text fontSize="xs" color="fg.muted">{t("profile.languageOutsideBrazilHint")}</Text>
                            </Box>
                        )}

                        <Flex direction="column" gap="3">
                            <Flex
                                as="button"
                                align="center"
                                gap="3"
                                p="4"
                                borderRadius="xl"
                                border="2px solid"
                                borderColor={selectedLocale === "pt-BR" ? "brand.primary" : "border.default"}
                                bg={selectedLocale === "pt-BR" ? "brand.primary/5" : "transparent"}
                                cursor="pointer"
                                transition="all 0.15s"
                                _hover={{ borderColor: "brand.primary/50" }}
                                onClick={() => setSelectedLocale("pt-BR")}
                            >
                                <Text fontSize="2xl">🇧🇷</Text>
                                <Box flex="1" textAlign="left">
                                    <Text fontWeight="600" fontSize="sm" color="fg.default">
                                        {t("profile.languagePt")}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">Português do Brasil</Text>
                                </Box>
                                {selectedLocale === "pt-BR" && (
                                    <Icon as={LuCheck} boxSize="18px" color="brand.primary" />
                                )}
                            </Flex>

                            <Flex
                                as="button"
                                align="center"
                                gap="3"
                                p="4"
                                borderRadius="xl"
                                border="2px solid"
                                borderColor={selectedLocale === "en-US" ? "brand.primary" : "border.default"}
                                bg={selectedLocale === "en-US" ? "brand.primary/5" : "transparent"}
                                cursor="pointer"
                                transition="all 0.15s"
                                _hover={{ borderColor: "brand.primary/50" }}
                                onClick={() => setSelectedLocale("en-US")}
                            >
                                <Text fontSize="2xl">🇺🇸</Text>
                                <Box flex="1" textAlign="left">
                                    <Text fontWeight="600" fontSize="sm" color="fg.default">
                                        {t("profile.languageEn")}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">English (United States)</Text>
                                </Box>
                                {selectedLocale === "en-US" && (
                                    <Icon as={LuCheck} boxSize="18px" color="brand.primary" />
                                )}
                            </Flex>
                        </Flex>

                        <Flex mt="5" gap="3">
                            <Button flex="1" variant="outline" borderRadius="xl" onClick={() => setLanguageOpen(false)}>
                                {t("profile.languageCancel")}
                            </Button>
                            <Button flex="2" bg="brand.primary" color="white" borderRadius="xl" _hover={{ bg: "brand.primary.dark" }} onClick={saveLanguagePreference}>
                                <Icon as={LuCheck} mr="2" />
                                {t("profile.languageSave")}
                            </Button>
                        </Flex>
                    </DialogBody>
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}


