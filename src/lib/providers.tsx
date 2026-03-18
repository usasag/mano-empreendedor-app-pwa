"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider as ChakraProvider } from "@/components/layout/provider";
import { AuthInitializer } from "@/features/auth/AuthInitializer";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { Toaster } from "@/components/ui/toaster";
import { AnalyticsBootstrap } from "@/components/analytics/AnalyticsBootstrap";
import { useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000,
                        refetchOnWindowFocus: false,
                    },
                },
            })
    );

    return (
        <ChakraProvider>
            <QueryClientProvider client={queryClient}>
                <AuthInitializer>
                    <AnalyticsBootstrap />
                    {children}
                    <Toaster />
                    <InstallPrompt />
                </AuthInitializer>
            </QueryClientProvider>
        </ChakraProvider>
    );
}
