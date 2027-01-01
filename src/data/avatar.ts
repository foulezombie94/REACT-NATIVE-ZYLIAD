/** Mid-dark hues so white initials stay readable on every one of them. */
export const AVATAR_COLORS = [
  '#C4603C',
  '#B8437A',
  '#7A55C7',
  '#4664D0',
  '#26789F',
  '#278062',
  '#6B7A26',
  '#5B6068',
] as const;

export const DEFAULT_COMPOSE_COLOR = '#000000';

/** Colors offered for the sidebar's write button; its icon is always white. */
export const COMPOSE_COLORS = [DEFAULT_COMPOSE_COLOR, ...AVATAR_COLORS] as const;

export function avatarInitials(name: string): string {
  const source = name.includes('@') ? name.split('@')[0] : name;
  const words = source.split(/[\s._-]+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => Array.from(word)[0]).join('').toUpperCase();
}

/** The color used until the user picks one: always the same for the same initials. */
export function defaultAvatarColor(initials: string): string {
  const sum = Array.from(initials).reduce((total, char) => total + (char.codePointAt(0) ?? 0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}
