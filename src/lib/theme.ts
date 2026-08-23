import type { Theme } from 'expo-router';

export const THEME = {
  light: {
    background: 'hsl(216 33% 98%)',
    foreground: 'hsl(222 47% 11%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(222 47% 11%)',
    primary: 'hsl(221 83% 53%)',
    primaryForeground: 'hsl(0 0% 100%)',
    border: 'hsl(214 32% 91%)',
    notification: 'hsl(14 91% 54%)',
  },
  dark: {
    background: 'hsl(222 47% 11%)',
    foreground: 'hsl(210 40% 98%)',
    card: 'hsl(218 33% 15%)',
    cardForeground: 'hsl(210 40% 98%)',
    primary: 'hsl(213 94% 68%)',
    primaryForeground: 'hsl(222 47% 11%)',
    border: 'hsl(215 25% 27%)',
    notification: 'hsl(14 93% 68%)',
  },
} as const;

export const NAV_THEME: { light: Theme; dark: Theme } = {
  light: {
    dark: false,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.notification,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' },
      medium: { fontFamily: 'System', fontWeight: '500' },
      bold: { fontFamily: 'System', fontWeight: '700' },
      heavy: { fontFamily: 'System', fontWeight: '900' },
    },
  },
  dark: {
    dark: true,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.notification,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' },
      medium: { fontFamily: 'System', fontWeight: '500' },
      bold: { fontFamily: 'System', fontWeight: '700' },
      heavy: { fontFamily: 'System', fontWeight: '900' },
    },
  },
};
