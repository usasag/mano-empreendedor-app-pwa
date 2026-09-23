"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Box, Flex, Text, Icon, Input, Button } from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { LuUser, LuPhone, LuMapPin, LuArrowRight } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import type { UDVRegion, UserInterest } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { USER_REGION_OPTIONS, getUserSelectableNucleosByRegion, regionHasNucleos, INTEREST_OPTIONS } from "@/lib/constants";
import { fetchStates, fetchCitiesByState, type IBGEState, type IBGECity } from "@/lib/ibge";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import { isOutsideBrazilRegion } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

type ProfileForm = {
    displayName: string;
    phone: string;
};

export default function CompleteProfilePage() {
    const router = useRouter();
    const { user, profile, completeProfile, loading } = useAuthStore();
    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [nucleo, setNucleo] = useState("");
    const [selectedInterests, setSelectedInterests] = useState<UserInterest[]>([]);
    const [states, setStates] = useState<IBGEState[]>([]);
    const [selectedState, setSelectedState] = useState<IBGEState | null>(null);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [selectedCity, setSelectedCity] = useState("");
    const [loadingStates, setLoadingStates] = useState(false);
    const [loadingCities, setLoadingCities] = useState(false);
    const [outsideBrazil, setOutsideBrazil] = useState(false);
    const [outsideBrazilLocation, setOutsideBrazilLocation] = useState("");
    const { t } = useLanguage();

    useEffect(() => {
        if (!selectedRegion) return;
        if (USER_REGION_OPTIONS.includes(selectedRegion)) return;
        setSelectedRegion("");
        setNucleo("");
    }, [selectedRegion]);

    useEffect(() => {
        const load = async () => {
            setLoadingStates(true);
            try {
                const res = await fetchStates();
                setStates(res);
            } catch {
                toaster.error({ title: t("completeProfile.errorLoadStates") });
            } finally {
                setLoadingStates(false);
            }
        };
        load();
    }, [t]);

    useEffect(() => {
        if (selectedState) {
            const load = async () => {
                setLoadingCities(true);
                setSelectedCity("");
                setCities([]);
                try {
                    const res = await fetchCitiesByState(selectedState.id);
                    setCities(res);
                } catch {
                    toaster.error({ title: t("completeProfile.errorLoadCities") });
                } finally {
                    setLoadingCities(false);
                }
            };
            load();
        }
    }, [selectedState, t]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ProfileForm>({
        resolver: zodResolver(
            z.object({
                displayName: z.string().min(3, t("completeProfile.minName")),
                phone: z
                    .string()
                    .min(10, t("completeProfile.invalidPhoneLong"))
                    .max(15, t("completeProfile.invalidPhoneShort")),
            })
        ),
        defaultValues: {
            displayName: profile?.displayName || user?.displayName || "",
            phone: profile?.phone || "",
        },
    });

    const missingFields = [
        !selectedRegion && t("completeProfile.regionLabel"),
        outsideBrazil && !outsideBrazilLocation.trim() && t("completeProfile.outsideLocationField"),
        !outsideBrazil && !selectedState && t("completeProfile.stateLabel"),
        !outsideBrazil && !selectedCity && t("completeProfile.cityLabel"),
    ].filter((field): field is string => Boolean(field));

    const toggleInterest = (interest: UserInterest) => {
        setSelectedInterests((prev) =>
            prev.includes(interest)
                ? prev.filter((i) => i !== interest)
                : [...prev, interest]
        );
    };

    const onSubmit = async (data: ProfileForm) => {
        if (!selectedRegion) {
            toaster.error({ title: t("completeProfile.errorSelectRegion") });
            return;
        }
        if (outsideBrazil && !outsideBrazilLocation.trim()) {
            toaster.error({ title: t("completeProfile.errorOutsideLocation") });
            return;
        }
        if (!outsideBrazil && (!selectedState || !selectedCity)) {
            toaster.error({ title: t("completeProfile.errorSelectStateCity") });
            return;
        }

        try {
            await completeProfile({
                displayName: data.displayName,
                phone: data.phone,
                region: selectedRegion,
                nucleo_local: nucleo,
                state: outsideBrazil ? "" : (selectedState?.sigla || ""),
                stateName: outsideBrazil ? "" : (selectedState?.nome || ""),
                city: outsideBrazil ? "" : selectedCity,
                outsideBrazil,
                outsideBrazilLocation: outsideBrazil ? outsideBrazilLocation.trim() : "",
                interests: selectedInterests,
            });
            if (selectedInterests.includes("vendedor")) {
                toaster.success({
                    title: t("completeProfile.successTitle"),
                    description: t("completeProfile.successSellerDescription"),
                });
                router.push("/my-store");
            } else {
                toaster.success({ title: t("completeProfile.successTitle") });
                router.push("/");
            }
        } catch {
            toaster.error({
                title: t("completeProfile.errorTitle"),
                description: t("completeProfile.errorDescription"),
            });
        }
    };

    return (
        <Box
            minH="100dvh"
            bg="linear-gradient(180deg, #14B8A6 0%, #0D9488 40%, var(--chakra-colors-bg-canvas) 40.1%)"
            display="flex"
            flexDirection="column"
        >
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                px="24px"
                pt="48px"
                pb="36px"
                color="white"
            >
                <Text fontSize="2xl" fontWeight="900">
                    {t("completeProfile.pageTitle")}
                </Text>
                <Text fontSize="sm" opacity={0.8} mt="4px">
                    {t("completeProfile.pageSubtitle")}
                </Text>
            </MotionBox>

            <MotionBox
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                mx="auto"
                w="calc(100% - 32px)"
                maxW="420px"
                bg="bg.surface"
                borderRadius="24px"
                p="28px"
                boxShadow="elevated"
                flex="1"
                mb="40px"
            >
                <form onSubmit={handleSubmit(onSubmit)}>
                    <Flex direction="column" gap="14px">
                        <Box>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={errors.displayName ? "error" : "border.default"}
                                px="14px"
                                _focusWithin={{ borderColor: "brand.secondary" }}
                            >
                                <Icon as={LuUser} boxSize="20px" color="fg.muted" mr="10px" />
                                <Input
                                    {...register("displayName")}
                                    placeholder={t("completeProfile.fullNamePlaceholder")}
                                    border="none"
                                    bg="transparent"
                                    py="13px"
                                    px="0"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    _placeholder={{ color: "fg.muted" }}
                                    color="fg.default"
                                />
                            </Flex>
                            {errors.displayName && (
                                <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                    {errors.displayName.message}
                                </Text>
                            )}
                        </Box>

                        <Box>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={errors.phone ? "error" : "border.default"}
                                px="14px"
                                _focusWithin={{ borderColor: "brand.secondary" }}
                            >
                                <Icon as={LuPhone} boxSize="20px" color="fg.muted" mr="10px" />
                                <Input
                                    {...register("phone")}
                                    type="tel"
                                    placeholder={t("completeProfile.phonePlaceholder")}
                                    border="none"
                                    bg="transparent"
                                    py="13px"
                                    px="0"
                                    _focus={{ outline: "none", boxShadow: "none" }}
                                    _placeholder={{ color: "fg.muted" }}
                                    color="fg.default"
                                />
                            </Flex>
                            {errors.phone && (
                                <Text fontSize="xs" color="error" mt="4px" ml="4px">
                                    {errors.phone.message}
                                </Text>
                            )}
                        </Box>

                        {/* Region Dropdown */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px" mt="8px">
                                {t("completeProfile.regionLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedRegion ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none">
                                <NativeSelectField
                                    value={selectedRegion}
                                    onChange={(e) => {
                                        const nextRegion = e.currentTarget.value as UDVRegion;
                                        const autoOutside = isOutsideBrazilRegion(nextRegion);
                                        setSelectedRegion(nextRegion);
                                        setNucleo("");
                                        if (autoOutside) {
                                            setOutsideBrazil(true);
                                            setSelectedState(null);
                                            setSelectedCity("");
                                            setCities([]);
                                        }
                                    }}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{t("completeProfile.selectRegion")}</option>
                                    {USER_REGION_OPTIONS.map((r) => (
                                        <option key={r} value={r}>{r}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>

                        {/* Núcleo — omitted entirely for regiões with none. */}
                        {(!selectedRegion || regionHasNucleos(selectedRegion)) && (
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                {t("completeProfile.nucleoLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor="border.default"
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={!selectedRegion}>
                                <NativeSelectField
                                    value={nucleo}
                                    onChange={(e) => setNucleo(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{!selectedRegion ? t("completeProfile.selectRegionFirst") : t("completeProfile.selectNucleo")}</option>
                                    {getUserSelectableNucleosByRegion(selectedRegion).map((n) => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>
                        )}

                        {/* Outside Brazil toggle + State/Location */}
                        <Box>
                            <Checkbox
                                checked={outsideBrazil}
                                onCheckedChange={(e) => {
                                    const checked = Boolean(e.checked);
                                    setOutsideBrazil(checked);
                                    if (checked) {
                                        setSelectedState(null);
                                        setSelectedCity("");
                                        setCities([]);
                                    } else {
                                        setOutsideBrazilLocation("");
                                    }
                                }}
                                mb="10px"
                            >
                                {t("completeProfile.outsideBrazilToggle")}
                            </Checkbox>

                            {outsideBrazil ? (
                                <>
                                    <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                        {t("completeProfile.whereLiveLabel")}
                                    </Text>
                                    <Flex
                                        align="center"
                                        bg="bg.panel"
                                        borderRadius="14px"
                                        border="1.5px solid"
                                        borderColor={outsideBrazilLocation ? "brand.secondary" : "border.default"}
                                        px="14px"
                                    >
                                        <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                        <Input
                                            value={outsideBrazilLocation}
                                            onChange={(e) => setOutsideBrazilLocation(e.target.value)}
                                            placeholder={t("completeProfile.whereLivePlaceholder")}
                                            border="none"
                                            bg="transparent"
                                            py="13px"
                                            px="0"
                                            _focus={{ outline: "none", boxShadow: "none" }}
                                            _placeholder={{ color: "fg.muted" }}
                                            color="fg.default"
                                        />
                                    </Flex>
                                </>
                            ) : (
                                <>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                {t("completeProfile.stateLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedState ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={loadingStates}>
                                <NativeSelectField
                                    value={selectedState?.id?.toString() || ""}
                                    onChange={(e) => {
                                        const state = states.find(s => s.id === Number(e.currentTarget.value));
                                        setSelectedState(state || null);
                                    }}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">{loadingStates ? t("completeProfile.loading") : t("completeProfile.selectState")}</option>
                                    {states.map((s) => (
                                        <option key={s.id} value={s.id}>{s.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                                </>
                            )}
                        </Box>

                        {/* City Dropdown */}
                        {!outsideBrazil && (
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                {t("completeProfile.cityLabel")}
                            </Text>
                            <Flex
                                align="center"
                                bg="bg.panel"
                                borderRadius="14px"
                                border="1.5px solid"
                                borderColor={selectedCity ? "brand.secondary" : "border.default"}
                                px="14px"
                            >
                                <Icon as={LuMapPin} boxSize="20px" color="fg.muted" mr="10px" />
                                <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none" disabled={!selectedState || loadingCities}>
                                <NativeSelectField
                                    value={selectedCity}
                                    onChange={(e) => setSelectedCity(e.currentTarget.value)}
                                    fontSize="sm"
                                    bg="transparent"
                                    border="none"
                                >
                                    <option value="">
                                        {!selectedState ? t("completeProfile.selectStateFirstCity") : loadingCities ? t("completeProfile.loading") : t("completeProfile.selectCity")}
                                    </option>
                                    {cities.map((c) => (
                                        <option key={c.id} value={c.nome}>{c.nome}</option>
                                    ))}
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Box>
                        )}

                        {/* Interest Chips */}
                        <Box>
                            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                {t("completeProfile.participationLabel")}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mb="10px">
                                {t("completeProfile.participationHint")}
                            </Text>
                            <Flex gap="10px" flexWrap="wrap">
                                {INTEREST_OPTIONS.map((opt) => (
                                    <Box
                                        key={opt.value}
                                        as="button"
                                        onClick={(e: React.MouseEvent) => { e.preventDefault(); toggleInterest(opt.value); }}
                                        px="16px"
                                        py="10px"
                                        borderRadius="full"
                                        bg={selectedInterests.includes(opt.value) ? "brand.secondary" : "bg.panel"}
                                        color={selectedInterests.includes(opt.value) ? "white" : "fg.muted"}
                                        border="1.5px solid"
                                        borderColor={selectedInterests.includes(opt.value) ? "brand.secondary" : "border.default"}
                                        fontWeight="600"
                                        fontSize="sm"
                                        cursor="pointer"
                                        transition="all 0.2s"
                                        _hover={{ borderColor: "brand.secondary" }}
                                    >
                                        {opt.label}
                                    </Box>
                                ))}
                            </Flex>
                        </Box>

                        {missingFields.length > 0 && (
                            <Text fontSize="xs" color="fg.muted" textAlign="center">
                                {t("completeProfile.missingHint", { fields: missingFields.join(", ") })}
                            </Text>
                        )}

                        <Button
                            type="submit"
                            w="100%"
                            bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
                            color="white"
                            py="15px"
                            borderRadius="14px"
                            fontWeight="700"
                            fontSize="md"
                            mt="8px"
                            opacity={missingFields.length > 0 ? 0.6 : 1}
                            _hover={{ opacity: 0.9 }}
                            loading={loading}
                            disabled={missingFields.length > 0 || loading}
                        >
                            {!loading && (
                                <Flex justify="center" align="center" gap="8px">
                                    <Text>{t("completeProfile.submit")}</Text>
                                    <Icon as={LuArrowRight} boxSize="20px" />
                                </Flex>
                            )}
                        </Button>
                    </Flex>
                </form>
            </MotionBox>
        </Box>
    );
}
