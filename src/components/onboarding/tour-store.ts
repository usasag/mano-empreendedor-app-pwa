"use client";

import { create } from "zustand";
import type { TourStep } from "./OnboardingTour";

interface ActiveTour {
    tourId: string;
    steps: TourStep[];
}

interface TourStore {
    activeTour: ActiveTour | null;
    startTour: (tourId: string, steps: TourStep[]) => void;
    stopTour: () => void;
}

/**
 * Global tour store that persists across route changes.
 * This solves the problem where starting a tour from the profile page
 * would unmount the OnboardingTour component when navigating away.
 */
export const useTourStore = create<TourStore>((set) => ({
    activeTour: null,
    startTour: (tourId, steps) => set({ activeTour: { tourId, steps } }),
    stopTour: () => set({ activeTour: null }),
}));
