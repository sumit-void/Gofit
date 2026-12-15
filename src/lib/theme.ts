export const colors = {
  bg: {
    primary: '#09090B',
    secondary: '#111113',
    card: '#18181B',
    cardHover: '#1F1F23',
    elevated: '#27272A',
    overlay: 'rgba(0,0,0,0.6)',
  },
  border: {
    subtle: '#27272A',
    default: '#3F3F46',
    strong: '#52525B',
  },
  text: {
    primary: '#FAFAFA',
    secondary: '#A1A1AA',
    muted: '#71717A',
    inverse: '#09090B',
  },
  accent: {
    green: '#22C55E',
    greenDark: '#16A34A',
    greenLight: '#4ADE80',
    greenBg: 'rgba(34,197,94,0.12)',
  },
  brand: {
    blue: '#3B82F6',
    blueDark: '#2563EB',
    blueLight: '#60A5FA',
    blueBg: 'rgba(59,130,246,0.12)',
  },
  status: {
    warning: '#F59E0B',
    warningBg: 'rgba(245,158,11,0.12)',
    error: '#EF4444',
    errorBg: 'rgba(239,68,68,0.12)',
    info: '#06B6D4',
    infoBg: 'rgba(6,182,212,0.12)',
  },
  macro: {
    protein: '#3B82F6',
    carbs: '#F59E0B',
    fat: '#EF4444',
    fiber: '#22C55E',
  },
  gradient: {
    green: ['#22C55E', '#10B981'] as const,
    blue: ['#3B82F6', '#06B6D4'] as const,
    purple: ['#8B5CF6', '#EC4899'] as const,
    orange: ['#F59E0B', '#EF4444'] as const,
    dark: ['#18181B', '#09090B'] as const,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  display: 40,
};

export const fontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  black: '900' as const,
};
