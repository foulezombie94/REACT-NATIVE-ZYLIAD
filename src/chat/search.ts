export type ChatSearch = {
  query: string;
  /** Position in the list of matching messages. */
  index: number;
};

/** Lowercases and drops accents one character at a time, so positions match the original text. */
function fold(value: string): string {
  return Array.from({ length: value.length }, (_, i) => value[i].normalize('NFD')[0].toLowerCase()[0]).join('');
}

export function textMatches(content: string, query: string): boolean {
  const needle = fold(query.trim());
  return needle.length > 0 && fold(content).includes(needle);
}

export function splitMatches(content: string, query: string): { text: string; match: boolean }[] {
  const needle = fold(query.trim());
  if (!needle) return [{ text: content, match: false }];
  const haystack = fold(content);
  const parts: { text: string; match: boolean }[] = [];
  let from = 0;
  for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, from)) {
    if (at > from) parts.push({ text: content.slice(from, at), match: false });
    from = at + needle.length;
    parts.push({ text: content.slice(at, from), match: true });
  }
  if (from < content.length) parts.push({ text: content.slice(from), match: false });
  return parts;
}
