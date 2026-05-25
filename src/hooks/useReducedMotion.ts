import { useState, useEffect } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Detects prefers-reduced-motion preference.
 * Returns false during SSR and initial hydration to avoid hydration mismatches,
 * then updates to the real value after mount.
 */
export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    const mql = window.matchMedia(QUERY);
    setPrefersReduced(mql.matches);

    const handler = (event: MediaQueryListEvent) => {
      setPrefersReduced(event.matches);
    };

    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  // Always return false until mounted to prevent hydration mismatch
  if (!hasMounted) return false;
  return prefersReduced;
}
