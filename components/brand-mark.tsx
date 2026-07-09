/** Wordmark glyph — three ascending bars echoing the priority gauge. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden fill="none">
      <rect x="2" y="11" width="4" height="7" rx="1" fill="var(--blueprint)" />
      <rect x="8" y="7" width="4" height="11" rx="1" fill="var(--blueprint)" />
      <rect x="14" y="2" width="4" height="16" rx="1" fill="var(--blueprint)" />
    </svg>
  );
}
