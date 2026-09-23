import { AppLocale, MessageCatalog } from "../types";
import { adminDashboardMessages } from "./admin/dashboard";
import { adminCatalogMessages } from "./admin/catalog";
import { adminLearningMessages } from "./admin/learning";
import { adminCommunityMessages } from "./admin/community";
import { adminActivityMessages } from "./admin/activity";

// Composed from per-area group files (disjoint top-level area keys, so a shallow
// merge is safe). Consumed as `t("admin.<area>.<key>")`.
export const adminMessages: Record<AppLocale, MessageCatalog> = {
    "pt-BR": {
        ...adminDashboardMessages["pt-BR"],
        ...adminCatalogMessages["pt-BR"],
        ...adminLearningMessages["pt-BR"],
        ...adminCommunityMessages["pt-BR"],
        ...adminActivityMessages["pt-BR"],
    },
    "en-US": {
        ...adminDashboardMessages["en-US"],
        ...adminCatalogMessages["en-US"],
        ...adminLearningMessages["en-US"],
        ...adminCommunityMessages["en-US"],
        ...adminActivityMessages["en-US"],
    },
};
