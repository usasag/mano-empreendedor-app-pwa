"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { WelcomeTourManager } from "@/components/onboarding/WelcomeTourManager";
import { getTourState } from "@/components/onboarding/OnboardingTour";
import { VENDOR_TOUR_ID } from "@/components/onboarding/tour-definitions";

export function GlobalOnboardingTour() {
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const initialized = useAuthStore((s) => s.initialized);
    const [shouldShow, setShouldShow] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        if (!initialized || !user || !profile || dismissed) {
            setShouldShow(false);
            return;
        }

        if (profile.profileComplete && profile.interests?.length > 0) {
            const vendorState = getTourState(VENDOR_TOUR_ID);
            if (!vendorState) {
                setShouldShow(true);
            }
        }
    }, [initialized, user?.uid, profile?.profileComplete, dismissed]);

    if (!shouldShow || !profile?.interests) return null;

    return (
        <WelcomeTourManager
            interests={profile.interests}
            onComplete={() => setShouldShow(false)}
        />
    );
}
