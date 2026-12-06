// Visual media helpers for opportunity cover cards and category tiles.
// Resolves bundled /visuals/*.jpg assets against Vite's BASE_URL so GitHub Pages
// sub-path deploys (/renisan/) always load visuals cleanly and offline.

const CATEGORY_FILE: Record<string, string> = {
  full_scholarship: 'visuals/type-scholarship.jpg',
  partial_scholarship: 'visuals/type-scholarship.jpg',
  scholarship: 'visuals/type-scholarship.jpg',
  exchange: 'visuals/type-exchange.jpg',
  fellowship: 'visuals/type-fellowship.jpg',
  internship: 'visuals/type-internship.jpg',
  competition: 'visuals/type-competition.jpg',
  training: 'visuals/type-training.jpg',
  job: 'visuals/type-job.jpg',
  hero: 'visuals/hero-3d.jpg'
};

export function assetBase(): string {
  const raw = (typeof import.meta !== 'undefined' && (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function visualForType(type: string | null | undefined): string {
  const rel = (type && CATEGORY_FILE[type]) || CATEGORY_FILE.scholarship;
  return `${assetBase()}${rel}`;
}
