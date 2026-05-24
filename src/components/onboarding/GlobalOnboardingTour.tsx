"use client";

import { useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { WelcomeTourManager } from "@/components/onboarding/WelcomeTourManager";
import { OnboardingTour, getTourState } from "@/components/onboarding/OnboardingTour";
import { useTourStore } from "@/components/onboarding/tour-store";
import { VENDOR_TOUR_ID, BUYER_TOUR_ID, INSTRUCTOR_TOUR_ID } from "@/components/onboarding/tour-definitions";
import type { UserInterest } from "@/types/user";

const TOUR_BY_INTEREST: Record<UserInterest, string> = {
    vendedor: VENDOR_TOUR_ID,
    comprador: BUYER_TOUR_ID,
    instrutor: INSTRUCTOR_TOUR_ID,
};

export function GlobalOnboardingTour() {
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const initialized = useAuthStore((s) => s.initialized);
    const [dismissed, setDismissed] = useState(false);

    // Global manual tour (started from profile page or elsewhere)
    const activeTour = useTourStore((s) => s.activeTour);
    const stopTour = useTourStore((s) => s.stopTour);

    // Manual tour takes priority over welcome tour
    if (activeTour) {
        return (
            <OnboardingTour
                steps={activeTour.steps}
                tourId={activeTour.tourId}
                onComplete={stopTour}
                onSkip={stopTour}
            />
        );
    }

    const shouldShow = Boolean(
        initialized
        && user
        && profile
        && !dismissed
        && profile.profileComplete
        && profile.interests?.some((interest) => {
            const tourId = TOUR_BY_INTEREST[interest as UserInterest];
            if (!tourId) return false;
            const state = getTourState(tourId);
            return !state?.completed;
        })
    );

    if (!shouldShow || !profile?.interests) return null;

    return (
        <WelcomeTourManager
            interests={profile.interests}
            onComplete={() => setDismissed(true)}
        />
    );
}
