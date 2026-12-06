import { describe, expect, it } from "vitest";
import {
  extractMediaFromHtmlPage,
  extractMediaFromRssBlock,
  fallbackVisualForType,
  isSafeMediaUrl,
  mergeExtractedMedia,
  parseVideoEmbed,
} from "@/lib/media";

describe("opportunity media helpers", () => {
  it("validates media URLs and blocks unsafe schemes or traversal", () => {
    expect(isSafeMediaUrl("https://cdn.example.org/banner.jpg")).toBe(true);
    expect(isSafeMediaUrl("http://example.org/poster.png")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:image/svg+xml,<svg/>")).toBe(false);
    expect(isSafeMediaUrl("/visuals/type-scholarship.jpg")).toBe(false);
    expect(isSafeMediaUrl("/visuals/type-scholarship.jpg", { allowLocalVisual: true })).toBe(true);
    expect(isSafeMediaUrl("/visuals/../secret.png", { allowLocalVisual: true })).toBe(false);
  });

  it("parses YouTube and Vimeo links into privacy-enhanced embeds", () => {
    const yt = parseVideoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5s");
    expect(yt).toEqual({
      provider: "youtube",
      id: "dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    });

    const shortYt = parseVideoEmbed("https://youtu.be/abcDEF12345");
    expect(shortYt?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0");

    const vimeo = parseVideoEmbed("https://vimeo.com/123456789");
    expect(vimeo).toEqual({
      provider: "vimeo",
      id: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?dnt=1",
      thumbnailUrl: null,
    });

    expect(parseVideoEmbed("https://example.org/not-a-video")).toBeNull();
  });

  it("extracts cover, gallery images, and video from RSS items while filtering noise", () => {
    const block = `
      <title>SAMPLE — Global Scholarship</title>
      <media:content url="https://cdn.example.org/hero.jpg" medium="image" />
      <enclosure url="https://cdn.example.org/poster.png" type="image/png" />
    `;
    const html = `
      <p><img src="https://s.w.org/images/core/emoji/14.png" width="16" height="16" /></p>
      <p><img data-src="/uploads/campus.webp" alt="University campus" /></p>
      <p><iframe src="https://www.youtube.com/embed/abcDEF12345"></iframe></p>
    `;
    const res = extractMediaFromRssBlock(block, "https://uni.example.org/post", html);
    expect(res.imageUrl).toBe("https://cdn.example.org/hero.jpg");
    expect(res.media.map((m) => [m.kind, m.url])).toEqual([
      ["image", "https://cdn.example.org/poster.png"],
      ["image", "https://uni.example.org/uploads/campus.webp"],
      ["video", "https://www.youtube.com/embed/abcDEF12345"],
    ]);
  });

  it("extracts og:image and article media while ignoring sidebar images and tiny icons", () => {
    const fullHtml = `<html><head>
      <meta property="og:image" content="https://cdn.example.org/og-cover.jpg" />
      <meta name="twitter:image" content="https://cdn.example.org/og-cover.jpg" />
    </head><body>
      <aside><img src="https://cdn.example.org/sidebar-ad.jpg" /></aside>
      <article>
        <img src="https://cdn.example.org/tiny.png" width="32" height="32" />
        <img src="https://cdn.example.org/workshop.jpg" alt="Workshop session" />
        <a href="https://youtu.be/xyz98765432">Watch info session</a>
      </article>
    </body></html>`;
    const articleHtml = fullHtml.match(/<article>[\s\S]*<\/article>/)![0];
    const res = extractMediaFromHtmlPage(fullHtml, articleHtml, "https://uni.example.org/call");

    expect(res.imageUrl).toBe("https://cdn.example.org/og-cover.jpg");
    expect(res.media).toEqual([
      { kind: "image", url: "https://cdn.example.org/workshop.jpg", alt: "Workshop session" },
      {
        kind: "video",
        url: "https://youtu.be/xyz98765432",
        thumbnailUrl: "https://i.ytimg.com/vi/xyz98765432/hqdefault.jpg",
      },
    ]);
  });

  it("merges and deduplicates page and RSS media cleanly", () => {
    const merged = mergeExtractedMedia(
      {
        imageUrl: "https://cdn.example.org/og.jpg",
        media: [{ kind: "image", url: "https://cdn.example.org/photo1.jpg" }],
      },
      {
        imageUrl: "https://cdn.example.org/rss-thumb.jpg",
        media: [{ kind: "image", url: "https://cdn.example.org/photo1.jpg" }],
      },
    );
    expect(merged.imageUrl).toBe("https://cdn.example.org/og.jpg");
    expect(merged.media.map((m) => m.url)).toEqual([
      "https://cdn.example.org/rss-thumb.jpg",
      "https://cdn.example.org/photo1.jpg",
    ]);
  });

  it("always resolves a local 3D category fallback visual", () => {
    expect(fallbackVisualForType("exchange")).toBe("/visuals/type-exchange.jpg");
    expect(fallbackVisualForType("unknown")).toBe("/visuals/type-scholarship.jpg");
  });
});
