/**
 * JoBento design tokens — one place for colours, spacing and radii.
 *
 * Light, energetic direction (adapted from Juan's sandow UI Kit Dribbble
 * reference): very light gray background, white cards with big radii and
 * soft shadows, and a bold "Pulse Orange" accent. Functional colours:
 *   orange = calories / carbs / actions
 *   blue   = fat / hydration / info
 *   green  = positive status / fiber
 *   black  = protein / primary buttons
 *   pink-red = alerts, amber = approaching a limit
 * Saturated metric tiles are used sparingly (hero + status rows) so the
 * app stays minimalist, not crowded. Change a value here and the whole
 * app updates. (Exercise #1 in the README!)
 */
export const colors = {
  bg: '#F4F4F6', // very light gray page background
  card: '#FFFFFF', // white card surface
  cardWarm: '#EDEEF2', // light gray fill (inputs, tracks, icon boxes)
  ink: '#141416', // near-black primary text
  muted: '#7A7A85', // gray secondary text
  accent: '#FF7A1A', // Pulse Orange — calories, carbs, actions
  accentDark: '#E85D04',
  accentSoft: '#FFE9D6', // pastel orange tint for selected/soft fills
  onAccent: '#FFFFFF', // text/icons sitting on the orange accent
  orange: '#FF7A1A',
  orangeSoft: '#FFE9D6',
  blue: '#2B50E0', // royal/cobalt — fat, hydration, info
  blueSoft: '#E1E8FD',
  green: '#5FA832', // lime green — positive status, fiber
  greenBright: '#8BD450',
  greenSoft: '#EAF6DC',
  pink: '#F0567A', // alert accent
  black: '#141416', // protein / primary buttons
  onBlack: '#FFFFFF',
  yellow: '#F2B705',
  border: '#E6E6EB', // hairline border on light surfaces
  danger: '#E5484D', // semantic: over a daily limit / destructive
  dangerSoft: '#FDE8E9',
  amber: '#E8A33D', // semantic: approaching a daily limit
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;
export const radius = { sm: 12, md: 16, lg: 24, xl: 28, pill: 999 } as const;

/** Soft, diffuse shadow that lifts white cards off the light background. */
export const cardShadow = {
  shadowColor: '#1A1A2E',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.06,
  shadowRadius: 16,
  elevation: 2,
} as const;

/** Warm glow under the raised orange add button. */
export const accentGlow = {
  shadowColor: '#FF7A1A',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.45,
  shadowRadius: 12,
  elevation: 6,
} as const;
