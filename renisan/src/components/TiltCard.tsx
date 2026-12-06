import { useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

interface TiltCardProps {
  children: ComponentChildren;
  class?: string;
  maxTilt?: number;
}

/**
 * Lightweight interactive 3D tilt container with cursor-tracking specular sheen.
 * Activates only for desktop mouse pointers and respects prefers-reduced-motion.
 */
export function TiltCard({ children, class: className = '', maxTilt = 3.5 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * (maxTilt * 2);
    const ry = (px - 0.5) * (maxTilt * 2);
    el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = '';
  };

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      class={`tilt-card ${className}`.trim()}
    >
      {children}
      <div aria-hidden="true" class="tilt-sheen" />
    </div>
  );
}
