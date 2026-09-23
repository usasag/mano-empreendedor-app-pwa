"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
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

/**
 * Screens where the tour must stay out of the way.
 *
 * Sign-in writes `user`/`profile` into the store while the browser is still on
 * /login — the redirect happens a moment later. Without this check the tour
 * rendered on top of the login screen, pointing at sidebar elements that do not
 * exist there.
 */
const AUTH_ROUTES = ["/login", "/register", "/recovery", "/complete-profile"];

export function GlobalOnboardingTour() {
    const pathname = usePathname();
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const initialized = useAuthStore((s) => s.initialized);
    const [dismissed, setDismissed] = useState(false);

    // Global manual tour (started from profile page or elsewhere)
    const activeTour = useTourStore((s) => s.activeTour);
    const stopTour = useTourStore((s) => s.stopTour);

    // Manual tour takes priority over welcome tour, but is equally out of place
    // on an auth screen.
    if (activeTour && !AUTH_ROUTES.some((route) => pathname?.startsWith(route))) {
        return (
            <OnboardingTour
                steps={activeTour.steps}
                tourId={activeTour.tourId}
                onComplete={stopTour}
                onSkip={stopTour}
            />
        );
    }

    const onAuthScreen = AUTH_ROUTES.some((route) => pathname?.startsWith(route));

    const shouldShow = Boolean(
        initialized
        && !onAuthScreen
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
