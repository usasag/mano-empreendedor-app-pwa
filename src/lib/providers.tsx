"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Provider as ChakraProvider } from "@/components/layout/provider";
import { AuthInitializer } from "@/features/auth/AuthInitializer";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { NotificationInitializer } from "@/components/notifications/NotificationInitializer";
import { GlobalOnboardingTour } from "@/components/onboarding/GlobalOnboardingTour";
import { PurchaseTracker } from "@/features/purchases/components/PurchaseTracker";
import { Toaster } from "@/components/ui/toaster";
import { AnalyticsBootstrap } from "@/components/analytics/AnalyticsBootstrap";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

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
            <MotionConfig reducedMotion="user">
            <QueryClientProvider client={queryClient}>
                <LanguageProvider>
                    <AuthInitializer>
                        <AnalyticsBootstrap />
                        <NotificationInitializer />
                        <GlobalOnboardingTour />
                        <PurchaseTracker />
                        {children}
                        <Toaster />
                        <InstallPrompt />
                    </AuthInitializer>
                </LanguageProvider>
            </QueryClientProvider>
            </MotionConfig>
        </ChakraProvider>
    );
}
