/**
 * JoBento design tokens — one place for colours, spacing and radii.
 *
 * Dark premium direction (adapted from Juan's Dribbble reference):
 * near-black background, charcoal card surfaces, off-white text, gray
 * secondary text, and ONE vivid orange accent used sparingly — active
 * states, the primary action, badges and links. Hairline borders and
 * slightly lighter surfaces separate cards instead of shadows.
 * Change a value here and the whole app updates. (Exercise #1 in the README!)
 */
export const colors = {
  bg: '#0B0B0D', // near-black page background
  card: '#17171B', // charcoal card surface
  cardWarm: '#1F1F25', // slightly lighter surface (inputs, tracks, icon boxes)
  ink: '#F5F2EC', // off-white primary text
  muted: '#9B978E', // gray secondary text
  accent: '#FF7A1A', // the one vivid orange accent
  accentDark: '#E85D04',
  accentSoft: '#2B1B0E', // dark orange tint for selected/soft fills
  onAccent: '#1A1206', // text/icons sitting on the orange accent
  orange: '#FF7A1A',
  orangeSoft: '#2B1B0E',
  yellow: '#F2C14E',
  border: '#26262D', // hairline border on dark surfaces
  danger: '#FF6B5E', // semantic: over a daily limit / destructive
  dangerSoft: '#2E1714',
  amber: '#E8A33D', // semantic: approaching a daily limit
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 24, pill: 999 } as const;

/** Dark UI separates surfaces with tone + hairlines, not shadows. */
export const cardShadow = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.25,
  shadowRadius: 6,
  elevation: 1,
} as const;
