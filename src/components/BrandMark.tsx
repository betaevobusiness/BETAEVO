interface BrandMarkProps {
  className?: string;
  title?: string;
}

/**
 * Exact geometric BETAEVO broken-stem BE monogram (viewBox="0 0 112 56").
 */
export function BrandMark({ className = 'h-6 w-auto', title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 112 56"
      fill="currentColor"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {/* Left glyph (B): segmented 3-piece vertical stem */}
      <rect x="2" y="4" width="6.5" height="8.5" rx="0.8" />
      <rect x="2" y="18.5" width="6.5" height="19" rx="0.8" />
      <rect x="2" y="43.5" width="6.5" height="8.5" rx="0.8" />
      {/* Left glyph (B): forward numeral-3 silhouette */}
      <path d="M12.5 4H36.5C46.2 4 52 9.4 52 17C52 22.4 48.8 26.2 43.2 28C48.8 29.8 52 33.6 52 39C52 46.6 46.2 52 36.5 52H12.5V43.5H35.8C40.4 43.5 43.2 41.4 43.2 38C43.2 34.4 40.2 32.2 34.8 32.2H12.5V23.8H34.8C40.2 23.8 43.2 21.6 43.2 18C43.2 14.6 40.4 12.5 35.8 12.5H12.5V4Z" />
      {/* Right glyph (E): mirrored numeral-3 silhouette */}
      <path d="M109.5 4H75.5C65.8 4 60 9.4 60 17C60 22.4 63.2 26.2 68.8 28C63.2 29.8 60 33.6 60 39C60 46.6 65.8 52 75.5 52H109.5V43.5H76.2C71.6 43.5 68.8 41.4 68.8 38C68.8 34.4 71.8 32.2 77.2 32.2H109.5V23.8H77.2C71.8 23.8 68.8 21.6 68.8 18C68.8 14.6 71.6 12.5 76.2 12.5H109.5V4Z" />
    </svg>
  );
}

interface BrandLockupProps {
  className?: string;
  markClassName?: string;
  textClassName?: string;
}

export function BrandLockup({
  className = '',
  markClassName = 'h-5 w-auto',
  textClassName = 'text-sm font-semibold tracking-[0.24em]',
}: BrandLockupProps) {
  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap ${className}`}>
      <BrandMark className={markClassName} />
      <span className={`uppercase ${textClassName}`}>BETAEVO</span>
    </span>
  );
}
