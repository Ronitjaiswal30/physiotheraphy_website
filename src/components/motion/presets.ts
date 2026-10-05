/**
 * Motion language (DESIGN_DIRECTION §7). Durations mirror the CSS tokens
 * (--dur-*) in seconds; easings mirror --ease-*.
 */
export const DUR = { fast: 0.12, base: 0.2, moderate: 0.32, slow: 0.6, line: 0.9 } as const;

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_STANDARD = [0.2, 0, 0, 1] as const;
export const EASE_BREATH = [0.37, 0, 0.63, 1] as const;

/** Reveal once, when ~25% in view. */
export const VIEWPORT = { once: true, amount: 0.25 } as const;
