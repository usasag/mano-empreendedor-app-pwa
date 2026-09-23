"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Box, Text } from "@chakra-ui/react";
import { getDesapegaItem } from "@/features/desapega/services";
import { DesapegaItemForm } from "@/features/desapega/components/DesapegaItemForm";
import { AccessDenied } from "@/components/AccessDenied";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { toaster } from "@/components/ui/toaster";
import type { DesapegaItem } from "@/types";

export default function EditDesapegaItemPage() {
    const params = useParams();
    const { t } = useLanguage();
    const { profile } = useAuthStore();
    const [item, setItem] = useState<DesapegaItem | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getDesapegaItem(params.id as string)
            .then(setItem)
            .catch(() => toaster.error({ title: t("desapega.itemLoadError") }))
            .finally(() => setLoading(false));
    }, [params.id, t]);

    if (loading || !profile) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">{t("desapega.loadingText")}</Text>
            </Box>
        );
    }

    if (!item) {
        return (
            <Box minH="100dvh" bg="bg.canvas" display="flex" alignItems="center" justifyContent="center">
                <Text color="fg.muted">{t("desapega.itemNotFound")}</Text>
            </Box>
        );
    }

    if (item.sellerId !== profile.uid && profile.role !== "administrador") {
        return <AccessDenied area={t("desapega.editAdTitle")} who={t("desapega.editAllowedWho")} />;
    }

    return <DesapegaItemForm item={item} />;
}
