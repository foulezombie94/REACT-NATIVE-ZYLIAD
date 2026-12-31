export const theme = {
  background: '#F9FAF5',
  greeting: '#343232',
  spark: '#D97757',
  placeholder: '#9E9C99',
  icon: '#383735',
  composerFill: 'rgba(255,255,255,0.72)',
  tabSelectedFill: '#ECECEA',
  userBubble: '#ECEAE6',
  send: '#D97757',
  tabIcon: '#8E8C88',
  tabIconSelected: '#252423',
  tabPill: '#ECECEA',
  hairline: 'rgba(0,0,0,0.06)',
  sidebarMuted: '#8E8C88',
  sidebarRow: '#383735',
  overlayDim: 'rgba(0,0,0,0.18)',
  sheet: '#F9F9F8',
  white: '#FFFFFF',
} as const;

export const chrome = {
  tabIcon: theme.tabIcon,
  tabIconSelected: theme.tabIconSelected,
  tabPill: theme.tabPill,
  hairline: theme.hairline,
  sidebarMuted: theme.sidebarMuted,
  sidebarRow: theme.sidebarRow,
} as const;
