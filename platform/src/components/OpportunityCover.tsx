"use client";

import { useState, type ReactNode } from "react";
import { Expand, Film, Images } from "lucide-react";
import { fallbackVisualForType, isSafeMediaUrl } from "@/lib/media";
import { typeGradient } from "./opportunityMeta";

/**
 * Renders the visual cover banner for an opportunity:
 * - Uses the opportunity's official/extracted `imageUrl` when available and valid.
 * - Falls back smoothly to our cohesive 3D category illustration when missing or unreachable.
 * - Supports floating glass overlay badges (`children`) and media/video count pills.
 */
export function OpportunityCover({
  imageUrl,
  type,
  alt = "",
  aspect = "wide",
  mediaCount = 0,
  videoCount = 0,
  priority = false,
  onExpand,
  expandLabel,
  className = "",
  children,
}: {
  imageUrl?: string | null;
  type: string;
  alt?: string;
  aspect?: "wide" | "banner" | "hero" | "thumb" | "compact";
  mediaCount?: number;
  videoCount?: number;
  priority?: boolean;
  onExpand?: () => void;
  expandLabel?: string;
  className?: string;
  children?: ReactNode;
}) {
  const validRemote = isSafeMediaUrl(imageUrl, { allowLocalVisual: true }) ? imageUrl!.trim() : null;
  const fallback = fallbackVisualForType(type);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveSrc = validRemote && failedSrc !== validRemote ? validRemote : fallback;
  const isFallback = effectiveSrc === fallback;

  const aspectCls =
    aspect === "hero"
      ? "aspect-[16/9] sm:aspect-[21/10]"
      : aspect === "thumb"
        ? "size-16 shrink-0 rounded-xl"
        : aspect === "compact"
          ? "aspect-[16/10] w-full sm:w-48 sm:shrink-0 sm:aspect-[4/3]"
          : aspect === "banner"
            ? "aspect-[2/1] w-full"
            : "aspect-[16/10] w-full";

  const gradient = typeGradient[type] ?? "from-lapis-deep to-lapis-glaze/60";

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${aspectCls} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary official provider domains; no SSRF proxy */}
      <img
        src={effectiveSrc}
        alt={isFallback ? "" : alt}
        aria-hidden={isFallback ? true : undefined}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (validRemote && failedSrc !== validRemote) {
            setFailedSrc(validRemote);
          }
        }}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
      />

      {/* Subtle bottom-to-top vignette so glass overlays stay high-contrast on bright photos */}
      {aspect !== "thumb" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-lapis-night/65 via-lapis-night/5 to-lapis-night/25"
        />
      )}

      {/* Subtle top specular highlight rim for 3D depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20"
      />

      {children}

      {/* Floating media & video count pill */}
      {aspect !== "thumb" && (mediaCount > 0 || videoCount > 0) && (
        <div className="pointer-events-none absolute bottom-3 end-3 flex items-center gap-1.5">
          {mediaCount > 0 && (
            <span className="glass-pill chip text-[11px]">
              <Images className="size-3.5" aria-hidden="true" />
              {mediaCount}
            </span>
          )}
          {videoCount > 0 && (
            <span className="glass-pill chip text-[11px]">
              <Film className="size-3.5" aria-hidden="true" />
              {videoCount}
            </span>
          )}
        </div>
      )}

      {/* Optional lightbox zoom trigger (used on Opportunity Detail hero) */}
      {onExpand && (
        <button
          type="button"
          onClick={onExpand}
          aria-label={expandLabel ?? "Expand visual"}
          className="glass-pill absolute bottom-3 start-3 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition hover:scale-105"
        >
          <Expand className="size-3.5" aria-hidden="true" />
          {expandLabel}
        </button>
      )}
    </div>
  );
}
