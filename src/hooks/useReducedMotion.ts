/**
 * Reduced-motion handling is delegated to framer-motion's
 * `<MotionConfig reducedMotion="user">` (see src/lib/providers.tsx), which
 * respects the OS setting at the animation layer.
 *
 * This hook intentionally always returns `false`. The previous implementation
 * read the media query only *after* mount, which flipped `false -> true` on the
 * first client render. Call sites used that value as
 * `prefersReduced ? {} : { initial, animate }`, so the flip removed the
 * `animate` prop right after framer had applied `initial` (opacity: 0),
 * stranding the element invisible for users with "reduce motion" enabled.
 *
 * Keeping the hook (returning a constant) avoids touching every call site while
 * removing that stranding bug; framer now owns reduced-motion behavior.
 */
export function useReducedMotion(): boolean {
  return false;
}
