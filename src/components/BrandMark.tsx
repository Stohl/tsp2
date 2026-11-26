/** Appens märke: ett T och en punkt, samma som ikonen. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#3a35e0" />
      <path d="M18 44V20h28" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="43" cy="41" r="8" fill="#ffd43b" />
    </svg>
  );
}
