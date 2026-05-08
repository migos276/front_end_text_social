/**
 * TEXT – The Obsidian Gallery
 * Thème centralisé pour l'application
 */

export const COLORS = {
  background: '#000000',
  surface: '#111111',
  surfaceLight: '#1A1A1A',
  text: '#FFFFFF',
  textSecondary: '#888888',
  border: '#2A2A2A',
  accent: '#FFFFFF',
  accentText: '#000000',
  tagBackground: '#1E1E1E',
  tagBorder: '#333333',
  error: '#FF4444',
  success: '#44FF44',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const TYPOGRAPHY = {
  logo: {
    fontSize: 48,
    fontWeight: '700' as const,
    letterSpacing: 4,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '400' as const,
    letterSpacing: 6,
    color: COLORS.textSecondary,
    textTransform: 'uppercase' as const,
  },
  slogan: {
    fontSize: 14,
    fontStyle: 'italic' as const,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  h1: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: COLORS.text,
  },
  h2: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: COLORS.text,
  },
  bodySecondary: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  immersive: {
    fontSize: 26,
    fontWeight: '500' as const,
    lineHeight: 36,
    textAlign: 'center' as const,
    color: COLORS.text,
  },
  tag: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
};

export const SHADOWS = {
  none: {},
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 50,
};
