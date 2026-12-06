"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { pickText, type Locale } from "@/i18n/config";
import {
  fallbackVisualForType,
  isSafeMediaUrl,
  parseVideoEmbed,
  type OpportunityMediaItem,
} from "@/lib/media";

interface GalleryEntry {
  kind: "image" | "video" | "poster";
  url: string;
  thumbnailUrl: string;
  embedUrl: string | null;
  caption: string;
  alt: string;
}

/**
 * Interactive related-media gallery & accessible full-screen lightbox for opportunity detail pages.
 * - Shows official photos, program posters, and click-to-play videos (youtube-nocookie / vimeo dnt).
 * - Zero third-party iframe requests until the user explicitly clicks play.
 */
export function OpportunityMediaGallery({
  locale,
  opportunityType,
  opportunityTitle,
  imageUrl,
  media = [],
  externalOpenIndex,
  onCloseExternal,
}: {
  locale: Locale;
  opportunityType: string;
  opportunityTitle: string;
  imageUrl?: string | null;
  media?: OpportunityMediaItem[] | null;
  externalOpenIndex?: number | null;
  onCloseExternal?: () => void;
}) {
  const t = useTranslations("Opportunities");
  const fallback = fallbackVisualForType(opportunityType);

  const entries = useMemo<GalleryEntry[]>(() => {
    const list: GalleryEntry[] = [];
    const seen = new Set<string>();

    const add = (item: OpportunityMediaItem) => {
      if (!isSafeMediaUrl(item.url, { allowLocalVisual: true })) return;
      const key = item.url.trim();
      if (seen.has(key)) return;
      seen.add(key);

      const video = item.kind === "video" ? parseVideoEmbed(key) : null;
      const thumb =
        item.thumbnailUrl && isSafeMediaUrl(item.thumbnailUrl, { allowLocalVisual: true })
          ? item.thumbnailUrl
          : video?.thumbnailUrl || (item.kind === "video" ? fallback : key);

      list.push({
        kind: item.kind,
        url: key,
        thumbnailUrl: thumb,
        embedUrl: video?.embedUrl ?? null,
        caption: item.caption ? pickText(item.caption, locale) : "",
        alt: item.alt || opportunityTitle,
      });
    };

    if (imageUrl && isSafeMediaUrl(imageUrl, { allowLocalVisual: true })) {
      add({ kind: "image", url: imageUrl, alt: opportunityTitle });
    }
    for (const m of media ?? []) add(m);
    return list;
  }, [imageUrl, media, locale, opportunityTitle, fallback]);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [playingVideo, setPlayingVideo] = useState(false);

  const openIndex = externalOpenIndex != null ? externalOpenIndex : activeIndex;

  const close = useCallback(() => {
    setActiveIndex(null);
    setPlayingVideo(false);
    onCloseExternal?.();
  }, [onCloseExternal]);

  const step = useCallback(
    (delta: number) => {
      if (entries.length <= 1) return;
      setPlayingVideo(false);
      setActiveIndex((prev) => {
        const current = prev ?? externalOpenIndex ?? 0;
        return (current + delta + entries.length) % entries.length;
      });
      if (externalOpenIndex != null) onCloseExternal?.();
    },
    [entries.length, externalOpenIndex, onCloseExternal],
  );

  useEffect(() => {
    if (openIndex == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, close, step]);

  // Only show the gallery section when there are extra media items beyond a single cover image.
  const galleryItems = entries.length > 1 || entries.some((e) => e.kind === "video") ? entries : [];
  const active = openIndex != null ? (entries[openIndex] ?? null) : null;

  return (
    <>
      {galleryItems.length > 0 && (
        <section className="card-3d flex flex-col gap-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="icon-3d size-9">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-start text-lg font-extrabold tracking-tight">{t("mediaTitle")}</h2>
                <p className="text-start text-xs text-muted">{t("mediaSubtitle")}</p>
              </div>
            </div>
            <span className="chip bg-surface-2 text-muted">
              {t("mediaCount", { count: galleryItems.length })}
            </span>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {galleryItems.map((item, idx) => (
              <li key={`${item.url}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setPlayingVideo(item.kind === "video" && Boolean(item.embedUrl));
                  }}
                  className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-2 text-start shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-pop"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element -- official external media with fallback */}
                    <img
                      src={item.thumbnailUrl}
                      alt={item.caption || item.alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.src.endsWith(fallback)) img.src = fallback;
                      }}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-lapis-night/60 via-transparent to-lapis-night/15"
                    />
                    <span className="glass-pill chip absolute start-2.5 top-2.5 text-[11px]">
                      {item.kind === "video" ? (
                        <Film className="size-3" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="size-3" aria-hidden="true" />
                      )}
                      {item.kind === "video"
                        ? t("mediaKindVideo")
                        : item.kind === "poster"
                          ? t("mediaKindPoster")
                          : t("mediaKindPhoto")}
                    </span>

                    {item.kind === "video" && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-gold-glaze text-[#1c1302] shadow-lg transition group-hover:scale-110">
                          <Play className="size-5 fill-current" aria-hidden="true" />
                        </span>
                      </span>
                    )}
                  </div>
                  {item.caption && (
                    <div className="w-full px-3 py-2">
                      <p className="truncate text-xs font-medium text-muted">{item.caption}</p>
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Full-screen accessible Lightbox */}
      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.caption || active.alt}
          onClick={close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-up relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-pop"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
                <span>
                  {(openIndex ?? 0) + 1} / {entries.length}
                </span>
                {active.caption && (
                  <>
                    <span>·</span>
                    <span className="line-clamp-1">{active.caption}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/^https?:\/\//.test(active.url) && (
                  <a
                    href={active.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 px-3 text-xs font-medium text-white/90 hover:bg-white/10"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    {t("openOriginalMedia")}
                  </a>
                )}
                <button
                  type="button"
                  onClick={close}
                  aria-label={t("closeLightbox")}
                  className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative flex min-h-[18rem] flex-1 items-center justify-center bg-black/40 p-2 sm:p-4">
              {active.kind === "video" && active.embedUrl ? (
                playingVideo ? (
                  <iframe
                    src={active.embedUrl}
                    title={active.caption || active.alt}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="aspect-video w-full rounded-2xl border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayingVideo(true)}
                    className="group relative aspect-video w-full overflow-hidden rounded-2xl"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={active.thumbnailUrl}
                      alt={active.caption || active.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/45">
                      <span className="flex size-16 items-center justify-center rounded-full bg-gold-glaze text-[#1c1302] shadow-lg transition group-hover:scale-110">
                        <Play className="size-7 fill-current" aria-hidden="true" />
                      </span>
                      <span className="glass-pill chip text-xs">{t("playVideo")}</span>
                    </span>
                  </button>
                )
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={active.url}
                  alt={active.caption || active.alt}
                  referrerPolicy="no-referrer"
                  className="max-h-[72dvh] max-w-full rounded-2xl object-contain"
                />
              )}

              {entries.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t("prevMedia")}
                    className="glass-pill absolute start-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full hover:scale-105"
                  >
                    <ChevronLeft className="flip-rtl size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t("nextMedia")}
                    className="glass-pill absolute end-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full hover:scale-105"
                  >
                    <ChevronRight className="flip-rtl size-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
