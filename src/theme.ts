import { useColorScheme } from 'react-native';
import { resolveAccent, type AccentTheme } from './data/accent';
import { usePreferences } from './preferences';

/** Colors that stay the same in both schemes. */
export const brand = {
  spark: '#D97757',
  white: '#FFFFFF',
} as const;

const light = {
  scheme: 'light' as 'light' | 'dark',
  background: '#F9FAF5',
  surface: '#FFFFFF',
  sheet: '#F9F9F8',
  popover: 'rgba(255,255,255,0.96)',
  tile: '#ECEBE9',
  greeting: '#343232',
  icon: '#383735',
  placeholder: '#9E9C99',
  error: 'rgba(220,38,38,0.82)',
  highlight: '#FBE3A4',
  highlightActive: '#F5B83D',
  hairline: 'rgba(0,0,0,0.06)',
  fieldBorder: 'rgba(0,0,0,0.14)',
  divider: 'rgba(0,0,0,0.2)',
  pressed: 'rgba(0,0,0,0.04)',
  grabber: 'rgba(0,0,0,0.18)',
  scrim: 'rgba(0,0,0,0.28)',
  scrimSoft: 'rgba(0,0,0,0.12)',
  toggleOff: '#D1D0CE',
  // Floating circle buttons
  neutralFill: '#ECECEA',
  glassBorder: 'rgba(255,255,255,0.7)',
  clearGlassFill: 'rgba(255,255,255,0.58)',
  clearGlassBorder: 'rgba(0,0,0,0.10)',
  // Composer
  composerShadow: 'rgba(0,0,0,0.07)',
  chipFill: '#F4F4F2',
  voiceFill: '#1C1C1C',
  voiceIcon: '#FFFFFF',
  // Chat
  userBubble: '#ECEAE6',
  assistantBubble: 'rgba(255,255,255,0.72)',
  // Tab bar
  tabIcon: '#8E8C88',
  tabIconSelected: '#252423',
  tabPill: '#ECECEA',
  // Sidebar and lists
  sidebar: '#FFFFFF',
  sidebarTitle: '#1C1C1C',
  sidebarSecondary: '#8E8E93',
  sidebarField: '#F2F2F7',
  sidebarMuted: '#8E8C88',
  sidebarRow: '#383735',
};

export type Theme = typeof light & AccentTheme;

const dark: typeof light = {
  scheme: 'dark',
  background: '#1A1A18',
  surface: '#2A2A27',
  sheet: '#1F1F1D',
  popover: '#2A2A27',
  tile: '#32322F',
  greeting: '#EDEBE6',
  icon: '#E6E4DF',
  placeholder: '#9C9A95',
  error: '#FF7A70',
  highlight: '#5E4A17',
  highlightActive: '#9A7112',
  hairline: 'rgba(255,255,255,0.10)',
  fieldBorder: 'rgba(255,255,255,0.18)',
  divider: 'rgba(255,255,255,0.24)',
  pressed: 'rgba(255,255,255,0.07)',
  grabber: 'rgba(255,255,255,0.28)',
  scrim: 'rgba(0,0,0,0.55)',
  scrimSoft: 'rgba(0,0,0,0.45)',
  toggleOff: '#4A4A46',
  neutralFill: '#3A3A36',
  glassBorder: 'rgba(255,255,255,0.08)',
  clearGlassFill: 'rgba(255,255,255,0.10)',
  clearGlassBorder: 'rgba(255,255,255,0.18)',
  composerShadow: 'rgba(0,0,0,0.35)',
  chipFill: '#3A3A36',
  voiceFill: '#F5F4F0',
  voiceIcon: '#1C1C1C',
  userBubble: '#3A3A36',
  assistantBubble: 'rgba(255,255,255,0.06)',
  tabIcon: '#8E8C88',
  tabIconSelected: '#F5F4F0',
  tabPill: '#32322F',
  sidebar: '#121211',
  sidebarTitle: '#F5F4F0',
  sidebarSecondary: '#98989D',
  sidebarField: '#2A2A27',
  sidebarMuted: '#98968F',
  sidebarRow: '#E6E4DF',
};

function withAccent(base: typeof light, accentId: Parameters<typeof resolveAccent>[0]): Theme {
  return { ...base, ...resolveAccent(accentId, base.scheme, base) };
}

export function themeForScheme(scheme: 'light' | 'dark'): Theme {
  return withAccent(scheme === 'dark' ? dark : light, 'default');
}

/** Resolves the Appearance setting (system / light / dark) to a palette. */
export function useTheme(): Theme {
  const { appearance, accentColor } = usePreferences();
  const system = useColorScheme();
  const scheme = appearance === 'system' ? (system === 'dark' ? 'dark' : 'light') : appearance;
  return withAccent(scheme === 'dark' ? dark : light, accentColor);
}

/** Builds both stylesheets once and returns a hook that picks the active one. */
export function createThemedStyles<T>(factory: (theme: Theme) => T): () => T {
  const sheets = {
    light: factory(withAccent(light, 'default')),
    dark: factory(withAccent(dark, 'default')),
  };
  return function useThemedStyles() {
    return sheets[useTheme().scheme];
  };
}
