import type { PlatformName, StreamingSource } from '../types/anime';

export interface PlatformStyle {
  name: PlatformName;
  shortTag: string;
  badgeClass: string;
  glowColor: string;
  searchUrl: (title: string) => string;
}

export const PLATFORM_STYLES: Record<PlatformName, PlatformStyle> = {
  Crunchyroll: {
    name: 'Crunchyroll',
    shortTag: 'CR',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-400/35 hover:bg-orange-500/25',
    glowColor: '#f97316',
    searchUrl: (title) => `https://www.crunchyroll.com/search?q=${encodeURIComponent(title)}`,
  },
  Netflix: {
    name: 'Netflix',
    shortTag: 'NF',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/35 hover:bg-rose-500/25',
    glowColor: '#f43f5e',
    searchUrl: (title) => `https://www.netflix.com/search?q=${encodeURIComponent(title)}`,
  },
  'Prime Video': {
    name: 'Prime Video',
    shortTag: 'PV',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35 hover:bg-sky-500/25',
    glowColor: '#38bdf8',
    searchUrl: (title) =>
      `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent(title)}`,
  },
  JioHotstar: {
    name: 'JioHotstar',
    shortTag: 'JH',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40 hover:bg-indigo-500/30',
    glowColor: '#818cf8',
    searchUrl: (title) =>
      `https://www.hotstar.com/in/explore?search_query=${encodeURIComponent(title)}`,
  },
  Hulu: {
    name: 'Hulu',
    shortTag: 'HL',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35 hover:bg-emerald-500/25',
    glowColor: '#10b981',
    searchUrl: (title) => `https://www.hulu.com/search?q=${encodeURIComponent(title)}`,
  },
  HIDIVE: {
    name: 'HIDIVE',
    shortTag: 'HD',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35 hover:bg-cyan-500/25',
    glowColor: '#06b6d4',
    searchUrl: (title) => `https://www.hidive.com/search?q=${encodeURIComponent(title)}`,
  },
  'Disney+': {
    name: 'Disney+',
    shortTag: 'D+',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/35 hover:bg-blue-500/25',
    glowColor: '#3b82f6',
    searchUrl: (title) => `https://www.disneyplus.com/search?q=${encodeURIComponent(title)}`,
  },
  YouTube: {
    name: 'YouTube',
    shortTag: 'YT',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-400/35 hover:bg-red-500/25',
    glowColor: '#ef4444',
    searchUrl: (title) =>
      `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' anime official')}`,
  },
};

const SITE_NORMALIZATION: Array<[RegExp, PlatformName]> = [
  [/crunchyroll/i, 'Crunchyroll'],
  [/netflix/i, 'Netflix'],
  [/amazon|prime video/i, 'Prime Video'],
  [/hotstar|jiohotstar/i, 'JioHotstar'],
  [/hulu/i, 'Hulu'],
  [/hidive/i, 'HIDIVE'],
  [/disney/i, 'Disney+'],
  [/youtube/i, 'YouTube'],
];

export function normalizeExternalLinksToSources(
  title: string,
  externalLinks: Array<{ site: string; url: string }> | undefined,
  curatedPlatforms?: PlatformName[]
): StreamingSource[] {
  const map = new Map<PlatformName, StreamingSource>();

  for (const link of externalLinks ?? []) {
    const matched = SITE_NORMALIZATION.find(([rx]) => rx.test(link.site));
    if (!matched) continue;
    const platform = matched[1];
    if (!map.has(platform)) {
      map.set(platform, {
        platform,
        url: link.url,
        verifiedDirect: true,
        regionHint: platform === 'JioHotstar' ? 'India / Regional' : 'Official Link',
      });
    }
  }

  for (const platform of curatedPlatforms ?? []) {
    if (!map.has(platform)) {
      map.set(platform, {
        platform,
        url: PLATFORM_STYLES[platform].searchUrl(title),
        verifiedDirect: false,
        regionHint: platform === 'JioHotstar' ? 'India Animeverse' : 'Title Lookup',
      });
    }
  }

  // Ensure users always have instant fallback locators across the big 4 if AniList lacked links
  if (map.size === 0) {
    (['Crunchyroll', 'Netflix', 'Prime Video', 'JioHotstar'] as PlatformName[]).forEach((platform) => {
      map.set(platform, {
        platform,
        url: PLATFORM_STYLES[platform].searchUrl(title),
        verifiedDirect: false,
        regionHint: 'Platform Search',
      });
    });
  }

  return Array.from(map.values());
}

export function getQuickWatchFallbackLinks(title: string): StreamingSource[] {
  return (['Crunchyroll', 'Netflix', 'Prime Video', 'JioHotstar'] as PlatformName[]).map((platform) => ({
    platform,
    url: PLATFORM_STYLES[platform].searchUrl(title),
    verifiedDirect: false,
    regionHint: 'Direct Search',
  }));
}
