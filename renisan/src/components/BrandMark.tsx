import { useId } from 'preact/hooks';

/**
 * The Renisan mark: a mortarboard on a lapis glazed tile, with a gold tassel
 * and a gold brick course along the base (inspired by the Ishtar Gate).
 */
export function BrandMark({ size = 34 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      class="brand-mark"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 192 192"
      width={size}
      height={size}
    >
      <defs>
        <linearGradient id={`brand-bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3a63e0" />
          <stop offset="60%" stop-color="#2142b5" />
          <stop offset="100%" stop-color="#13287a" />
        </linearGradient>
      </defs>
      <rect width="192" height="192" rx="44" fill={`url(#brand-bg-${uid})`} />
      <rect
        x="3"
        y="3"
        width="186"
        height="186"
        rx="41"
        fill="none"
        stroke="#ffffff"
        stroke-opacity="0.18"
        stroke-width="3"
      />
      <g fill="#edb43a">
        <rect x="30" y="150" width="40" height="12" rx="2.5" />
        <rect x="76" y="150" width="40" height="12" rx="2.5" />
        <rect x="122" y="150" width="40" height="12" rx="2.5" />
      </g>
      <path d="M96 36L156 66L96 96L36 66L96 36Z" fill="#ffffff" />
      <path
        d="M58 82V112C58 124 75 134 96 134C117 134 134 124 134 112V82L96 101L58 82Z"
        fill="#dfe7ff"
      />
      <rect x="147" y="69" width="8" height="40" rx="4" fill="#edb43a" />
      <circle cx="151" cy="114" r="7" fill="#edb43a" />
    </svg>
  );
}
