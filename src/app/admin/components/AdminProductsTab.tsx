"use client";

import { useMemo, useState } from "react";
import { Badge, Box, Button, Flex, Icon, Separator, Text, Input } from "@chakra-ui/react";
import { LuCheck, LuFilter, LuListOrdered, LuX } from "react-icons/lu";
import type { Product } from "@/types/store";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatProductPrice } from "@/features/marketplace/price";

const productStatusColors: Record<string, string> = {
    pending: "yellow",
    approved: "green",
    rejected: "red",
};

interface AdminProductsTabProps {
    products: Product[];
    onProductStatus: (storeId: string, productId: string, status: Product["status"]) => Promise<void>;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string, storeId?: string) => void;
}

type GroupSort = "catalog_value_desc" | "catalog_value_asc" | "store_name_asc" | "item_count_desc";
type ItemSort = "price_desc" | "price_asc" | "title_asc";

interface ProductGroup {
    storeId: string;
    storeName: string;
    region: string;
    catalogValue: number;
    products: Product[];
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
    }).format(value);
}

export function AdminProductsTab({ products, onProductStatus, onRequestRejection }: AdminProductsTabProps) {
    const { t, locale } = useLanguage();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<Product["status"] | "">("");
    const [regionFilter, setRegionFilter] = useState<string>("");
    const [storeFilter, setStoreFilter] = useState<string>("");
    const [categoryFilter, setCategoryFilter] = useState<string>("");
    const [groupSort, setGroupSort] = useState<GroupSort>("catalog_value_desc");
    const [itemSort, setItemSort] = useState<ItemSort>("price_desc");
    const [showFiltersPanel, setShowFiltersPanel] = useState(false);
    const [showSortingPanel, setShowSortingPanel] = useState(false);

    const storeOptions = useMemo(() => {
        const map = new Map<string, string>();
        products.forEach((product) => {
            if (!map.has(product.storeId)) {
                map.set(product.storeId, product.storeName);
            }
        });
        return Array.from(map.entries())
            .map(([value, label]) => ({ value, label }))
            .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
    }, [products]);

    const regionOptions = useMemo(() => {
        const values = Array.from(new Set(products.map((product) => product.region).filter(Boolean)));
        return values.sort((a, b) => a.localeCompare(b, "pt-BR"));
    }, [products]);

    const categoryOptions = useMemo(() => {
        const values = new Set<string>();
        products.forEach((product) => {
            (product.tags || []).forEach((tag) => values.add(tag));
        });
        return Array.from(values).sort((a, b) => a.localeCompare(b, "pt-BR"));
    }, [products]);

    const filteredProducts = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return products.filter((product) => {
            const matchesSearch = normalizedSearch
                ? product.title.toLowerCase().includes(normalizedSearch) ||
                  product.storeName.toLowerCase().includes(normalizedSearch) ||
                  (product.tags || []).some((tag) => tag.toLowerCase().includes(normalizedSearch))
                : true;
            const matchesStatus = statusFilter ? product.status === statusFilter : true;
            const matchesRegion = regionFilter ? product.region === regionFilter : true;
            const matchesStore = storeFilter ? product.storeId === storeFilter : true;
            const matchesCategory = categoryFilter
                ? (product.tags || []).some((tag) => tag.toLowerCase() === categoryFilter.toLowerCase())
                : true;

            return matchesSearch && matchesStatus && matchesRegion && matchesStore && matchesCategory;
        });
    }, [products, search, statusFilter, regionFilter, storeFilter, categoryFilter]);

    const groupedProducts = useMemo(() => {
        const groupsMap = new Map<string, ProductGroup>();

        filteredProducts.forEach((product) => {
            const existing = groupsMap.get(product.storeId);
            if (existing) {
                existing.products.push(product);
                existing.catalogValue += Number(product.price || 0);
                return;
            }

            groupsMap.set(product.storeId, {
                storeId: product.storeId,
                storeName: product.storeName,
                region: product.region || "",
                catalogValue: Number(product.price || 0),
                products: [product],
            });
        });

        const groups = Array.from(groupsMap.values()).map((group) => {
            const sortedProducts = [...group.products].sort((a, b) => {
                if (itemSort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
                if (itemSort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
                return a.title.localeCompare(b.title, "pt-BR");
            });
            return {
                ...group,
                products: sortedProducts,
            };
        });

        groups.sort((a, b) => {
            if (groupSort === "catalog_value_desc") return b.catalogValue - a.catalogValue;
            if (groupSort === "catalog_value_asc") return a.catalogValue - b.catalogValue;
            if (groupSort === "item_count_desc") return b.products.length - a.products.length;
            return a.storeName.localeCompare(b.storeName, "pt-BR");
        });

        return groups;
    }, [filteredProducts, groupSort, itemSort]);

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                    <Text fontWeight="700">{t("admin.products.heading", { count: filteredProducts.length })}</Text>
                    <Flex gap={2} wrap="wrap">
                        <Button
                            size="sm"
                            variant={showFiltersPanel ? "solid" : "outline"}
                            px={4}
                            borderRadius="xl"
                            onClick={() => setShowFiltersPanel((prev) => !prev)}
                        >
                            <Icon as={LuFilter} /> {t("admin.products.filters")}
                        </Button>
                        <Button
                            size="sm"
                            variant={showSortingPanel ? "solid" : "outline"}
                            px={4}
                            borderRadius="xl"
                            onClick={() => setShowSortingPanel((prev) => !prev)}
                        >
                            <Icon as={LuListOrdered} /> {t("admin.products.sort")}
                        </Button>
                    </Flex>
                </Flex>
            </Box>

            {(showFiltersPanel || showSortingPanel) && (
                <Box px={5} py={4} borderBottom="1px solid" borderColor="border.default" bg="bg.surface">
                    <Flex direction="column" gap={3}>
                        {showFiltersPanel && (
                            <Flex gap={3} wrap="wrap">
                                <Box minW="220px" flex="1">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.searchLabel")}</Text>
                                    <Input
                                        size="sm"
                                        px={3}
                                        borderRadius="lg"
                                        placeholder={t("admin.products.searchPlaceholder")}
                                        value={search}
                                        onChange={(e) => setSearch(e.currentTarget.value)}
                                    />
                                </Box>

                                <Box minW="180px">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.statusLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={statusFilter} onChange={(e) => setStatusFilter(e.currentTarget.value as Product["status"] | "") }>
                                            <option value="">{t("admin.products.allStatuses")}</option>
                                            <option value="pending">{t("admin.products.status.pending")}</option>
                                            <option value="approved">{t("admin.products.status.approved")}</option>
                                            <option value="rejected">{t("admin.products.status.rejected")}</option>
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>

                                <Box minW="180px">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.storeLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={storeFilter} onChange={(e) => setStoreFilter(e.currentTarget.value)}>
                                            <option value="">{t("admin.products.allStores")}</option>
                                            {storeOptions.map((store) => (
                                                <option key={store.value} value={store.value}>{store.label}</option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>

                                <Box minW="160px">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.regionLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={regionFilter} onChange={(e) => setRegionFilter(e.currentTarget.value)}>
                                            <option value="">{t("admin.products.allRegions")}</option>
                                            {regionOptions.map((region) => (
                                                <option key={region} value={region}>{region}</option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>

                                <Box minW="180px">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.categoryLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={categoryFilter} onChange={(e) => setCategoryFilter(e.currentTarget.value)}>
                                            <option value="">{t("admin.products.allCategories")}</option>
                                            {categoryOptions.map((category) => (
                                                <option key={category} value={category}>{category}</option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                            </Flex>
                        )}

                        {showSortingPanel && (
                            <Flex gap={3} wrap="wrap">
                                <Box minW="260px" flex="1">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.groupSortLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={groupSort} onChange={(e) => setGroupSort(e.currentTarget.value as GroupSort)}>
                                            <option value="catalog_value_desc">{t("admin.products.sortCatalogValueDesc")}</option>
                                            <option value="catalog_value_asc">{t("admin.products.sortCatalogValueAsc")}</option>
                                            <option value="item_count_desc">{t("admin.products.sortItemCountDesc")}</option>
                                            <option value="store_name_asc">{t("admin.products.sortStoreNameAsc")}</option>
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>

                                <Box minW="260px" flex="1">
                                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("admin.products.itemSortLabel")}</Text>
                                    <NativeSelectRoot size="sm">
                                        <NativeSelectField value={itemSort} onChange={(e) => setItemSort(e.currentTarget.value as ItemSort)}>
                                            <option value="price_desc">{t("admin.products.sortPriceDesc")}</option>
                                            <option value="price_asc">{t("admin.products.sortPriceAsc")}</option>
                                            <option value="title_asc">{t("admin.products.sortTitleAsc")}</option>
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                            </Flex>
                        )}
                    </Flex>
                </Box>
            )}

            {groupedProducts.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.products.empty")}</Text>
            ) : (
                groupedProducts.map((group, groupIdx) => (
                    <Box key={group.storeId}>
                        <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                            <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                                <Box>
                                    <Text fontWeight="700">{group.storeName}</Text>
                                    <Flex gap={2} mt={1} wrap="wrap">
                                        <Badge borderRadius="full" px={2} py={1} fontSize="xs" colorPalette="blue">
                                            {t("admin.products.itemCount", { count: group.products.length })}
                                        </Badge>
                                        <Badge borderRadius="full" px={2} py={1} fontSize="xs" colorPalette="green">
                                            {t("admin.products.catalogValue", { value: formatCurrency(group.catalogValue) })}
                                        </Badge>
                                        {group.region && (
                                            <Badge borderRadius="full" px={2} py={1} fontSize="xs" variant="outline">
                                                {group.region}
                                            </Badge>
                                        )}
                                    </Flex>
                                </Box>
                            </Flex>
                        </Box>

                        {group.products.map((product, idx) => (
                            <Box key={product.id}>
                                <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                    <Box flex="1" minW="200px">
                                        <Flex align="center" gap={2}>
                                            <Text fontWeight="600" fontSize="sm">{product.title}</Text>
                                            <Badge p={1} colorPalette={productStatusColors[product.status]} fontSize="xs">
                                                {t(`admin.products.status.${product.status}`)}
                                            </Badge>
                                        </Flex>
                                        <Text fontSize="xs" color="fg.muted">{t("admin.products.price", { value: formatProductPrice(product, locale) })}</Text>
                                        {(product.tags || []).length > 0 && (
                                            <Flex mt={1} gap={1} wrap="wrap">
                                                {product.tags.slice(0, 3).map((tag) => (
                                                    <Badge key={`${product.id}-${tag}`} variant="subtle" borderRadius="full" px={2} py={1} fontSize="xs">
                                                        {tag}
                                                    </Badge>
                                                ))}
                                            </Flex>
                                        )}
                                    </Box>
                                    <Flex gap={2}>
                                        {product.status !== "approved" && (
                                            <Button
                                                size="sm"
                                                bg="green.500"
                                                color="white"
                                                px={4}
                                                borderRadius="xl"
                                                _hover={{ bg: "green.600" }}
                                                onClick={() => onProductStatus(product.storeId, product.id, "approved")}
                                            >
                                                <Icon as={LuCheck} /> {t("admin.products.approve")}
                                            </Button>
                                        )}
                                        {product.status !== "rejected" && (
                                            <Button
                                                size="sm"
                                                bg="red.500"
                                                color="white"
                                                px={4}
                                                borderRadius="xl"
                                                _hover={{ bg: "red.600" }}
                                                onClick={() => onRequestRejection(product.id, "product", product.title, product.storeId)}
                                            >
                                                <Icon as={LuX} /> {t("admin.products.reject")}
                                            </Button>
                                        )}
                                    </Flex>
                                </Flex>
                                {idx < group.products.length - 1 && <Separator />}
                            </Box>
                        ))}

                        {groupIdx < groupedProducts.length - 1 && <Separator />}
                    </Box>
                ))
            )}
        </Box>
    );
}
