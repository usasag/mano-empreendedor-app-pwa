"use client";

import { useEffect, useState } from "react";
import { Box, Flex, Text, Icon, Button } from "@chakra-ui/react";
import { LuMapPin, LuPencil } from "react-icons/lu";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { fetchStates, fetchCitiesByState, type IBGEState, type IBGECity } from "@/lib/ibge";
import { toaster } from "@/components/ui/toaster";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export interface DesapegaLocation {
    state: string;
    stateName: string;
    city: string;
}

interface DesapegaLocationFieldProps {
    state: string;
    stateName: string;
    city: string;
    region: string;
    editing: boolean;
    onEditingChange: (editing: boolean) => void;
    onChange: (next: DesapegaLocation) => void;
}

/** Where a listing is shown, defaulting to the seller's own city. */
export function DesapegaLocationField({
    state,
    stateName,
    city,
    region,
    editing,
    onEditingChange,
    onChange,
}: DesapegaLocationFieldProps) {
    const { t } = useLanguage();
    const [states, setStates] = useState<IBGEState[]>([]);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [loadingStates, setLoadingStates] = useState(false);
    const [loadingCities, setLoadingCities] = useState(false);
    const [selectedStateId, setSelectedStateId] = useState<number | null>(null);

    useEffect(() => {
        if (!editing) return;

        const loadStates = async () => {
            setLoadingStates(true);
            try {
                const res = await fetchStates();
                setStates(res);

                if (state) {
                    const match = res.find((s) => s.sigla === state);
                    if (match) {
                        setSelectedStateId(match.id);
                    }
                }
            } catch {
                toaster.error({ title: t("desapega.stateLoadError") });
            } finally {
                setLoadingStates(false);
            }
        };

        void loadStates();
    }, [editing, state, t]);

    useEffect(() => {
        if (!editing || !selectedStateId) {
            setCities((prev) => (prev.length ? [] : prev));
            return;
        }

        const loadCities = async () => {
            setLoadingCities(true);
            try {
                const res = await fetchCitiesByState(selectedStateId);
                setCities(res);
            } catch {
                toaster.error({ title: t("desapega.cityLoadError") });
            } finally {
                setLoadingCities(false);
            }
        };

        void loadCities();
    }, [editing, selectedStateId, t]);

    return (
        <Box bg="bg.panel" borderRadius="12px" p="16px">
            <Flex align="center" justify="space-between" gap="8px" mb="8px">
                <Flex align="center" gap="8px">
                    <Icon as={LuMapPin} boxSize="18px" color="brand.secondary" />
                    <Text fontSize="sm" fontWeight="600" color="fg.default">
                        {t("desapega.locationLabel")}
                    </Text>
                </Flex>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEditingChange(!editing)}
                    px={4}
                    gap="6px"
                >
                    <Icon as={LuPencil} />
                    {editing ? t("desapega.closeLocationBtn") : t("desapega.editLocationBtn")}
                </Button>
            </Flex>
            <Text fontSize="sm" color="fg.muted">
                {city || t("desapega.cityUndefined")}, {stateName || state || t("desapega.stateUndefined")}
            </Text>
            <Text fontSize="xs" color="fg.muted" mt="4px">
                {t("desapega.regionText", { region })}
            </Text>

            {editing && (
                <Flex direction="column" gap={3} mt={3}>
                    <Box>
                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("desapega.stateLabel")}</Text>
                        <NativeSelectRoot size="sm" disabled={loadingStates}>
                            <NativeSelectField
                                aria-label={t("desapega.stateLabel")}
                                value={selectedStateId?.toString() || ""}
                                onChange={(e) => {
                                    const next = states.find((s) => s.id === Number(e.currentTarget.value));
                                    if (!next) return;
                                    setSelectedStateId(next.id);
                                    onChange({ state: next.sigla, stateName: next.nome, city: "" });
                                }}
                            >
                                <option value="">{loadingStates ? t("desapega.loadingStatesOption") : t("desapega.selectStateFirstOption")}</option>
                                {states.map((s) => (
                                    <option key={s.id} value={s.id}>{s.nome}</option>
                                ))}
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>

                    <Box>
                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("desapega.cityLabel")}</Text>
                        <NativeSelectRoot size="sm" disabled={!selectedStateId || loadingCities}>
                            <NativeSelectField
                                aria-label={t("desapega.cityLabel")}
                                value={city}
                                onChange={(e) => onChange({ state, stateName, city: e.currentTarget.value })}
                            >
                                <option value="">
                                    {!selectedStateId
                                        ? t("desapega.selectStateFirstOption")
                                        : loadingCities
                                            ? t("desapega.loadingCitiesOption")
                                            : t("desapega.allCitiesOption")}
                                </option>
                                {cities.map((c) => (
                                    <option key={c.id} value={c.nome}>{c.nome}</option>
                                ))}
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                </Flex>
            )}
        </Box>
    );
}
