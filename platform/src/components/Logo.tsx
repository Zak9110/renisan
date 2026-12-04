/** Brand mark: the graduation cap from the app icon, drawn in the current accent color. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 192 192" className={className} aria-hidden="true" focusable="false">
      <rect width="192" height="192" rx="44" className="fill-accent" />
      <path d="M96 42L152 70L96 98L40 70L96 42Z" className="fill-bg" />
      <path
        d="M58 84V118C58 130 75 140 96 140C117 140 134 130 134 118V84L96 103L58 84Z"
        className="fill-bg"
        opacity="0.8"
      />
      <rect x="144" y="74" width="8" height="44" rx="4" className="fill-bg" />
    </svg>
  );
}
