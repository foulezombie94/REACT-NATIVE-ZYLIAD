/** Matches iOS `ZyliadCreditsFormat.display`. */
export function formatCredits(credits: number): string {
  if (!Number.isFinite(credits)) return '—';
  const rounded = Math.round(credits);
  if (rounded === credits) return String(rounded);
  return credits.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 0 });
}