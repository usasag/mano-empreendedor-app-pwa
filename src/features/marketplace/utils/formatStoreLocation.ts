import { Store } from "@/types/store";

/**
 * Formats a store's location for display.
 *
 * - If city AND state exist: "{city}/{state} - {region}" (or just "{city}/{state}" if no region)
 * - If city or state missing: just "{region}" or empty string
 * - Never produces broken formatting (lone slashes, lone hyphens, double spaces)
 */
export function formatStoreLocation(store: Pick<Store, "city" | "state" | "region">): string {
    const { city, state, region } = store;

    const hasCity = Boolean(city && city.trim());
    const hasState = Boolean(state && state.trim());
    const hasRegion = Boolean(region && region.trim());

    if (hasCity && hasState) {
        const cityState = `${city!.trim()}/${state!.trim()}`;
        return hasRegion ? `${cityState} - ${region!.trim()}` : cityState;
    }

    return hasRegion ? region!.trim() : "";
}
