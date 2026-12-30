export const colors = {
  // Brand — calm deep teal & reassuring sage
  primary: '#0F5C6E',
  primaryDark: '#0A404D',
  primaryLight: '#1E7A8E',
  brandHighlight: '#A8E0D6',
  primarySoft: '#E4F0EE',
  primaryBorder: '#C7DFDB',
  accent: '#2E8B8B',
  accentSoft: '#EAF4F3',

  // Neutrals — warm accessible surfaces
  background: '#F4F7F6',
  surface: '#FFFFFF',
  surfaceSubtle: '#EDF2F1',
  border: '#D9E3E1',
  borderStrong: '#BCCAC7',

  // Text — WCAG AA+ contrast against surface & background
  textPrimary: '#16282E',
  textSecondary: '#465C63',
  textMuted: '#52666D',
  textOnPrimary: '#FFFFFF',

  // Semantic
  success: '#1D6F52',
  successSoft: '#E6F4EE',
  successBorder: '#BFE2D3',
  warning: '#8A5A12',
  warningSoft: '#FDF4E3',
  warningBorder: '#EED6A8',
  danger: '#A63030',
  dangerSoft: '#FCECEC',
  dangerBorder: '#EBC2C2',
  info: '#1D567A',
  infoSoft: '#E8F2F8',
  infoBorder: '#BFD9E9',

  // Overlay
  overlay: 'rgba(14, 34, 40, 0.45)',
} as const;

export const borders = {
  subtle: { width: 1, color: colors.border },
  control: { width: 1, color: colors.borderStrong },
  focus: { width: 2, color: colors.primary },
  danger: { width: 2, color: colors.danger },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
    letterSpacing: 0.1,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  button: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    letterSpacing: 0.1,
  },
} as const;

export const shadows = {
  card: {
    shadowColor: '#0E262E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0B2F39',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
} as const;

export const layout = {
  maxContentWidth: 680,
  screenPadding: spacing.xl,
  touchTargetMin: 48,
} as const;

export const componentTokens = {
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: borders.subtle.width,
    borderColor: borders.subtle.color,
    padding: spacing.xl,
    gap: spacing.md,
  },
  button: {
    borderRadius: radii.md,
    minHeight: layout.touchTargetMin,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: borders.control.width,
    borderColor: borders.control.color,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: layout.touchTargetMin,
    color: colors.textPrimary,
    ...typography.body,
  },
} as const;
