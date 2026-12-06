// ============================================
// Renisan Platform — Opportunity Media Helpers
// Pure utilities for validating, resolving, extracting, and presenting
// opportunity visuals (cover images, posters, and privacy-first video embeds).
// ============================================

import type { OpportunityMediaItem } from "@/db/schema";

export type { OpportunityMediaItem };

export interface ExtractedMedia {
  imageUrl: string | null;
  media: OpportunityMediaItem[];
}

export interface ParsedVideoEmbed {
  provider: "youtube" | "vimeo";
  id: string;
  embedUrl: string;
  thumbnailUrl: string | null;
}

/** Local 3D-styled category visuals used as zero-latency fallbacks (and offline PWA covers). */
export const CATEGORY_VISUAL: Record<string, string> = {
  scholarship: "/visuals/type-scholarship.jpg",
  exchange: "/visuals/type-exchange.jpg",
  fellowship: "/visuals/type-fellowship.jpg",
  internship: "/visuals/type-internship.jpg",
  competition: "/visuals/type-competition.jpg",
  training: "/visuals/type-training.jpg",
  job: "/visuals/type-job.jpg",
};

export function fallbackVisualForType(type: string | null | undefined): string {
  return (type && CATEGORY_VISUAL[type]) || CATEGORY_VISUAL.scholarship!;
}

const LOCAL_VISUAL_RE = /^\/visuals\/[a-z0-9._-]+\.(?:png|webp|jpe?g|svg)$/i;

/** Accepts safe http(s) URLs and (optionally) our bundled local /visuals/ illustrations. */
export function isSafeMediaUrl(
  raw: string | null | undefined,
  options: { allowLocalVisual?: boolean } = {},
): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (options.allowLocalVisual && LOCAL_VISUAL_RE.test(trimmed)) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Parses YouTube or Vimeo links into privacy-enhanced click-to-play embed info. */
export function parseVideoEmbed(raw: string | null | undefined): ParsedVideoEmbed | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = u.pathname.replace(/^\/+/, "").split("/")[0] ?? "";
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return {
        provider: "youtube",
        id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    let id = "";
    if (u.pathname === "/watch") {
      id = u.searchParams.get("v") ?? "";
    } else {
      const m = /^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\b/.exec(u.pathname);
      id = m?.[1] ?? "";
    }
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return {
        provider: "youtube",
        id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = /\/(?:video\/)?(\d{6,12})\b/.exec(u.pathname);
    if (m?.[1]) {
      return {
        provider: "vimeo",
        id: m[1],
        embedUrl: `https://player.vimeo.com/video/${m[1]}?dnt=1`,
        thumbnailUrl: null,
      };
    }
  }
  return null;
}

const NOISE_IMAGE_RE =
  /(?:1x1|pixel|spacer|blank|transparent|tracking|analytics|beacon|doubleclick|googlesyndication|facebook\.com\/tr|gravatar\.com|wp-emoji|s\.w\.org\/images\/core\/emoji|smilies|favicon|sprite|share[-_]|social[-_]|avatar|author[-_]photo|logo[-_]small|placeholder\.gif|\.ico(?:$|\?)|\.svg(?:$|\?))/i;

function decodeHtmlAttr(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

/** Resolves and filters an image URL found inside an RSS feed or article page. */
export function normalizeExtractedImageUrl(raw: string | null | undefined, baseUrl: string): string | null {
  if (!raw) return null;
  const cleaned = decodeHtmlAttr(raw);
  if (!cleaned || cleaned.startsWith("data:") || cleaned.startsWith("javascript:")) return null;
  try {
    const resolved = new URL(cleaned, baseUrl);
    if (resolved.protocol !== "https:" && resolved.protocol !== "http:") return null;
    const href = resolved.toString();
    if (href.length > 900 || NOISE_IMAGE_RE.test(href)) return null;
    return href;
  } catch {
    return null;
  }
}

function readAttr(tag: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const m = re.exec(tag);
  return m ? decodeHtmlAttr(m[1] ?? m[2] ?? m[3] ?? "") : null;
}

function isTinyImgTag(tag: string): boolean {
  const w = Number(readAttr(tag, "width") ?? "");
  const h = Number(readAttr(tag, "height") ?? "");
  if (Number.isFinite(w) && w > 0 && w < 120) return true;
  if (Number.isFinite(h) && h > 0 && h < 120) return true;
  return false;
}

function canonicalKey(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname.toLowerCase()}${u.pathname}`.replace(/\/+$/, "");
  } catch {
    return url.trim().toLowerCase();
  }
}

const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp|avif|gif)(?:$|\?)/i;

/** Extracts primary cover + additional images/videos from an RSS/Atom item block. */
export function extractMediaFromRssBlock(block: string, itemUrl: string, contentHtml = ""): ExtractedMedia {
  const images: { url: string; alt?: string }[] = [];
  const videos: OpportunityMediaItem[] = [];
  const seen = new Set<string>();

  const pushImage = (raw: string | null, alt?: string | null) => {
    const url = normalizeExtractedImageUrl(raw, itemUrl);
    if (!url) return;
    const key = canonicalKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    images.push({ url, ...(alt && alt.length > 2 ? { alt: alt.slice(0, 180) } : {}) });
  };

  const pushVideo = (raw: string | null) => {
    if (!raw) return;
    const parsed = parseVideoEmbed(decodeHtmlAttr(raw));
    if (!parsed) return;
    const key = `${parsed.provider}:${parsed.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    videos.push({
      kind: "video",
      url: decodeHtmlAttr(raw),
      ...(parsed.thumbnailUrl ? { thumbnailUrl: parsed.thumbnailUrl } : {}),
    });
  };

  // 1. Standard RSS/Atom media elements (<media:content>, <media:thumbnail>, <enclosure>, <itunes:image>)
  for (const m of block.matchAll(/<(?:media:content|media:thumbnail|enclosure|itunes:image)\b[^>]*>/gi)) {
    const tag = m[0];
    const url = readAttr(tag, "url") ?? readAttr(tag, "href");
    const type = (readAttr(tag, "type") ?? "").toLowerCase();
    const medium = (readAttr(tag, "medium") ?? "").toLowerCase();
    if (!url) continue;
    if (
      /^<(?:media:thumbnail|itunes:image)/i.test(tag) ||
      medium === "image" ||
      type.startsWith("image/") ||
      (!type && IMAGE_EXT_RE.test(url))
    ) {
      if (!isTinyImgTag(tag)) pushImage(url);
    }
  }

  // 2. <img> and embedded YouTube/Vimeo inside feed HTML body
  const html = contentHtml || "";
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (isTinyImgTag(tag)) continue;
    const src = readAttr(tag, "data-src") ?? readAttr(tag, "data-lazy-src") ?? readAttr(tag, "src");
    pushImage(src, readAttr(tag, "alt"));
  }
  for (const m of html.matchAll(/<iframe\b[^>]*>/gi)) {
    pushVideo(readAttr(m[0], "src"));
  }
  for (const m of html.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)) {
    pushVideo(m[1] ?? null);
  }

  const imageUrl = images[0]?.url ?? null;
  const media: OpportunityMediaItem[] = [
    ...images.slice(1, 5).map<OpportunityMediaItem>((img) => ({
      kind: "image",
      url: img.url,
      ...(img.alt ? { alt: img.alt } : {}),
    })),
    ...videos.slice(0, 2),
  ];

  return { imageUrl, media };
}

/** Extracts OpenGraph/Twitter cover image + article photos & official videos from a fetched page. */
export function extractMediaFromHtmlPage(
  fullHtml: string,
  articleHtml: string,
  pageUrl: string,
): ExtractedMedia {
  const images: { url: string; alt?: string }[] = [];
  const videos: OpportunityMediaItem[] = [];
  const seen = new Set<string>();

  const pushImage = (raw: string | null, alt?: string | null) => {
    const url = normalizeExtractedImageUrl(raw, pageUrl);
    if (!url) return;
    const key = canonicalKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    images.push({ url, ...(alt && alt.length > 2 ? { alt: alt.slice(0, 180) } : {}) });
  };

  const pushVideo = (raw: string | null) => {
    if (!raw) return;
    const parsed = parseVideoEmbed(decodeHtmlAttr(raw));
    if (!parsed) return;
    const key = `${parsed.provider}:${parsed.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    videos.push({
      kind: "video",
      url: decodeHtmlAttr(raw),
      ...(parsed.thumbnailUrl ? { thumbnailUrl: parsed.thumbnailUrl } : {}),
    });
  };

  // 1. OpenGraph & Twitter card image meta tags (most reliable official hero image)
  for (const m of fullHtml.slice(0, 40_000).matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const prop = (readAttr(tag, "property") ?? readAttr(tag, "name") ?? "").toLowerCase();
    if (prop === "og:image" || prop === "og:image:secure_url" || prop === "twitter:image") {
      pushImage(readAttr(tag, "content"));
    }
  }

  // 2. Images & video embeds strictly inside the main article body (never sidebars/ads)
  const scope = articleHtml || "";
  for (const m of scope.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (isTinyImgTag(tag)) continue;
    const src = readAttr(tag, "data-src") ?? readAttr(tag, "data-lazy-src") ?? readAttr(tag, "src");
    pushImage(src, readAttr(tag, "alt"));
  }
  for (const m of scope.matchAll(/<iframe\b[^>]*>/gi)) {
    pushVideo(readAttr(m[0], "src"));
  }
  for (const m of scope.matchAll(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["']/gi)) {
    pushVideo(m[1] ?? null);
  }

  const imageUrl = images[0]?.url ?? null;
  const media: OpportunityMediaItem[] = [
    ...images.slice(1, 5).map<OpportunityMediaItem>((img) => ({
      kind: "image",
      url: img.url,
      ...(img.alt ? { alt: img.alt } : {}),
    })),
    ...videos.slice(0, 2),
  ];

  return { imageUrl, media };
}

/** Merges page-extracted media (preferred for og:image) with RSS-extracted media, deduplicated. */
export function mergeExtractedMedia(primary: ExtractedMedia, secondary: ExtractedMedia): ExtractedMedia {
  const imageUrl = primary.imageUrl ?? secondary.imageUrl ?? null;
  const seen = new Set<string>();
  if (imageUrl) seen.add(canonicalKey(imageUrl));

  const media: OpportunityMediaItem[] = [];
  const addItem = (item: OpportunityMediaItem) => {
    if (media.length >= 6) return;
    const key =
      item.kind === "video"
        ? (() => {
            const p = parseVideoEmbed(item.url);
            return p ? `${p.provider}:${p.id}` : canonicalKey(item.url);
          })()
        : canonicalKey(item.url);
    if (seen.has(key)) return;
    seen.add(key);
    media.push(item);
  };

  if (secondary.imageUrl && secondary.imageUrl !== imageUrl) {
    addItem({ kind: "image", url: secondary.imageUrl });
  }
  for (const item of primary.media) addItem(item);
  for (const item of secondary.media) addItem(item);

  return { imageUrl, media };
}
