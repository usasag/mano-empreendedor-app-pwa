"use client";

import { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store";
import {
    getAdminDashboardMetrics,
    getAuditLogs,
    getInstructorDashboardMetrics,
    getSellerDashboardMetrics,
} from "@/features/metrics/services";
import type { AuditLogFilters, MetricsFilters } from "@/features/metrics/types";

export function useAdminDashboardMetrics(filters: MetricsFilters) {
    return useQuery({
        queryKey: ["admin", "metrics", "dashboard", filters],
        queryFn: () => getAdminDashboardMetrics(filters),
        staleTime: 60 * 1000,
        refetchInterval: (query) => (query.state.error ? false : 30 * 1000),
        retry: 1,
    });
}

export function useSellerDashboardMetrics(filters: MetricsFilters) {
    const profile = useAuthStore((s) => s.profile);

    return useQuery({
        queryKey: ["seller", "metrics", "dashboard", profile?.uid, filters],
        queryFn: async () => {
            if (!profile) {
                throw new Error("Perfil não carregado");
            }
            return getSellerDashboardMetrics(profile, filters);
        },
        enabled: !!profile,
        staleTime: 60 * 1000,
        refetchInterval: (query) => (query.state.error ? false : 30 * 1000),
        retry: 1,
    });
}

export function useInstructorDashboardMetrics(filters: MetricsFilters) {
    const profile = useAuthStore((s) => s.profile);

    return useQuery({
        queryKey: ["instructor", "metrics", "dashboard", profile?.uid, filters],
        queryFn: async () => {
            if (!profile) {
                throw new Error("Perfil não carregado");
            }
            return getInstructorDashboardMetrics(profile, filters);
        },
        enabled: !!profile,
        staleTime: 60 * 1000,
        refetchInterval: (query) => (query.state.error ? false : 30 * 1000),
        retry: 1,
    });
}

export function useAuditLogs(filters: AuditLogFilters) {
    const query = useInfiniteQuery({
        queryKey: ["admin", "metrics", "audit", filters],
        initialPageParam: undefined as { timestampMs: number; id: string } | undefined,
        queryFn: ({ pageParam }) => getAuditLogs(filters, pageParam),
        getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
        staleTime: 30 * 1000,
        refetchInterval: (query) => (query.state.error ? false : 30 * 1000),
        retry: 1,
    });

    const rows = useMemo(
        () => query.data?.pages.flatMap((page) => page.rows) || [],
        [query.data?.pages]
    );

    const total = rows.length;

    return {
        ...query,
        rows,
        total,
    };
}
