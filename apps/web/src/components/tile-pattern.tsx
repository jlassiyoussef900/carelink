/**
 * Faience tiles: rows of eight-point stars, as on walls in Tunis and Sidi Bou
 * Said. Only for the look, tone on tone, on the green blocks.
 */
export function TilePattern({
  id,
  className = "",
  color = "rgb(255 255 255 / 0.07)",
}: {
  /** One per pattern on a page. */
  id: string;
  className?: string;
  color?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
    >
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <path
            d="M28 10l5.27 5.27h7.46v7.46L46 28l-5.27 5.27v7.46h-7.46L28 46l-5.27-5.27h-7.46v-7.46L10 28l5.27-5.27v-7.46h7.46Z"
            fill="none"
            stroke={color}
            strokeWidth="1.2"
          />
          <path
            d="M0 0l4 4M56 0l-4 4M0 56l4-4M56 56l-4-4"
            stroke={color}
            strokeWidth="1.2"
          />
          <circle cx="28" cy="28" r="3" fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
