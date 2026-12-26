/** Removes street-level detail from a free-text address before it is shown publicly. */
export function publicPlace(value: string | null | undefined): string {
  const segments = (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (segments.length === 0) return '—';
  const hasDigit = (s: string) => /\d/.test(s);
  if (segments.length === 1) return hasDigit(segments[0]) ? 'Address on file' : segments[0];

  const rest = hasDigit(segments[0]) ? segments.slice(1) : segments;
  const cleaned = rest
    .map((s) => s.split(/\s+/).filter((word) => !hasDigit(word)).join(' '))
    .filter(Boolean);
  return cleaned.slice(-2).join(', ') || 'Address on file';
}

/** About 1 km precision: enough to draw a route, not enough to identify a home. */
export function publicCoordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}
