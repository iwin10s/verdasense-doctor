/**
 * Design tokens: the single source for colours, type, radii and spacing.
 * Values mirror the patient app's lib/theme/ (app_colors.dart,
 * app_typography.dart, app_radii.dart, app_spacing.dart). app/globals.css
 * declares the same values for Tailwind's @theme; tests/tokens.test.ts
 * fails if the two drift apart.
 */

export const colors = {
  canvas: '#F7FAFF',
  surface: '#FFFFFF',
  'surface-subtle': '#F1F3FF',
  'surface-selected': '#EFF4FF',
  primary: '#2563EB',
  'primary-pressed': '#1D4ED8',
  'on-primary': '#FFFFFF',
  heading: '#163B65',
  body: '#172B4D',
  secondary: '#64748B',
  disabled: '#94A3B8',
  border: '#E2E8F0',
  'border-input': '#CBD5E1',
  divider: '#F1F5F9',
  success: '#047857',
  'success-bg': '#ECFDF5',
  'success-border': '#A7F3D0',
  warning: '#B45309',
  'warning-bg': '#FFFBEB',
  'warning-border': '#FDE68A',
  danger: '#B91C1C',
  'danger-bg': '#FEF2F2',
  'danger-border': '#FCA5A5',
  'primary-border': '#BFDBFE',
  'tissue-granulation': '#DC2626',
  'tissue-granulation-edge': '#991B1B',
  'tissue-slough': '#FACC15',
  'tissue-slough-edge': '#A16207',
  'tissue-necrotic': '#1E293B',
  'tissue-necrotic-edge': '#0F172A',
  'chart-grid': '#E8EDFF',
  /** Tint under solid chart runs (the app's chartFill: primary at 8%). */
  'chart-fill': '#2563EB14',
  scrim: '#0F172A73',
  transparent: '#00000000',
} as const;

/** px; line height in px. Body ≥ 14px, captions ≥ 12px (architecture §2.5). */
export const typography = {
  'headline-lg': { size: 30, lineHeight: 38, weight: 700, tracking: '-0.02em' },
  'headline-md': { size: 24, lineHeight: 32, weight: 600, tracking: '-0.015em' },
  'headline-sm': { size: 20, lineHeight: 28, weight: 600, tracking: '-0.01em' },
  'title-md': { size: 17, lineHeight: 24, weight: 600, tracking: '-0.01em' },
  'metric-display': { size: 28, lineHeight: 34, weight: 600, tracking: '-0.02em' },
  'body-lg': { size: 16, lineHeight: 24, weight: 400, tracking: '0em' },
  'body-md': { size: 15, lineHeight: 22, weight: 400, tracking: '0em' },
  'body-sm': { size: 14, lineHeight: 20, weight: 400, tracking: '0em' },
  button: { size: 15, lineHeight: 20, weight: 600, tracking: '0em' },
  'label-md': { size: 14, lineHeight: 18, weight: 600, tracking: '0.01em' },
  'label-sm': { size: 12, lineHeight: 16, weight: 500, tracking: '0.02em' },
} as const;

/** px */
export const radii = { sm: 4, md: 8, lg: 12, sheet: 24, full: 9999 } as const;

/**
 * Spacing and fixed sizes (px), used as Tailwind spacing names: `p-md`,
 * `gap-sm`, `w-sidebar`, `h-touch`. Numeric spacing (`p-13`) doesn't exist.
 * Gaps and padding follow the patient app's app_spacing.dart; sizes follow the
 * Stitch layout (sidebar, top bar, panels) and the 40px touch target.
 */
export const spacing = {
  none: 0,
  '2xs': 2,
  xs: 4,
  sm: 8,
  smd: 12,
  md: 16,
  page: 20,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
  'icon-sm': 16,
  'icon-md': 20,
  'icon-lg': 32,
  'avatar-sm': 32,
  'avatar-md': 40,
  'avatar-lg': 48,
  touch: 40,
  input: 48,
  'thumb-sm': 48,
  'thumb-md': 64,
  topbar: 64,
  sidebar: 240,
  'list-col': 360,
  panel: 440,
  dialog: 480,
  textarea: 128,
  /** Width of the roster's search field (Stitch Patients). */
  search: 288,
  /** Plot height of WoundSizeChart. */
  chart: 240,
  'auth-card': 896,
  'auth-min': 540,
  content: 1280,
} as const;

/** Aspect ratios (Tailwind `aspect-frame`). */
export const aspect = { frame: '16 / 10' } as const;

/** Smallest allowed font sizes, checked by tests. */
export const MIN_BODY_PX = 14;
export const MIN_CAPTION_PX = 12;
