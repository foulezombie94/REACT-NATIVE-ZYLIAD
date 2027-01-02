type AccentBase = {
  scheme: 'light' | 'dark';
  userBubble: string;
  icon: string;
};

const SPARK = '#D97757';
const WHITE = '#FFFFFF';

export const ACCENT_IDS = [
  'default',
  'blue',
  'green',
  'yellow',
  'pink',
  'orange',
  'purple',
  'neutral',
] as const;

export type AccentId = (typeof ACCENT_IDS)[number];

const ACCENT_SWATCH: Record<Exclude<AccentId, 'default' | 'neutral'>, string> = {
  blue: '#2F6FED',
  green: '#1F9D6A',
  yellow: '#E0B000',
  pink: '#E04B8A',
  orange: '#E07A2F',
  purple: '#7B5CDB',
};

export function isAccentId(value: string | null | undefined): value is AccentId {
  return ACCENT_IDS.includes(value as AccentId);
}

export function accentLabel(id: AccentId, language: 'fr' | 'en', scheme: 'light' | 'dark'): string {
  const french = language === 'fr';
  switch (id) {
    case 'default':
      return french ? 'Par défaut' : 'Default';
    case 'blue':
      return french ? 'Bleu' : 'Blue';
    case 'green':
      return french ? 'Vert' : 'Green';
    case 'yellow':
      return french ? 'Jaune' : 'Yellow';
    case 'pink':
      return french ? 'Rose' : 'Pink';
    case 'orange':
      return 'Orange';
    case 'purple':
      return french ? 'Violet' : 'Purple';
    case 'neutral':
      if (scheme === 'dark') return french ? 'Blanc' : 'White';
      return french ? 'Noir' : 'Black';
  }
}

export function accentSwatch(id: AccentId, scheme: 'light' | 'dark'): string {
  if (id === 'default') return SPARK;
  if (id === 'neutral') return scheme === 'dark' ? '#F5F4F0' : '#111111';
  return ACCENT_SWATCH[id];
}

function onAccent(color: string): string {
  return color === ACCENT_SWATCH.yellow || color === '#F5F4F0' ? '#1C1C1C' : '#FFFFFF';
}

export type AccentTheme = {
  accent: string;
  onAccent: string;
  userBubble: string;
  userBubbleText: string;
  sendFill: string;
  sendIcon: string;
  writeFill: string;
  writeIcon: string;
};

/** Default keeps Zyliad’s current bubbles, send button, and write button. A chosen accent recolors those, like ChatGPT. */
export function resolveAccent(id: AccentId, scheme: 'light' | 'dark', base: AccentBase): AccentTheme {
  if (id === 'default') {
    return {
      accent: SPARK,
      onAccent: WHITE,
      userBubble: base.userBubble,
      userBubbleText: base.icon,
      sendFill: SPARK,
      sendIcon: WHITE,
      writeFill: '#000000',
      writeIcon: WHITE,
    };
  }

  const accent = accentSwatch(id, scheme);
  const foreground = onAccent(accent);
  return {
    accent,
    onAccent: foreground,
    userBubble: accent,
    userBubbleText: foreground,
    sendFill: accent,
    sendIcon: foreground,
    writeFill: accent,
    writeIcon: foreground,
  };
}
