import { CURATED_ANIME_CATALOG } from '../data/catalog';
import { normalizeAniListMedia, type AniListMediaRaw } from '../data/catalogBuilder';
import { ANIME_NEWS_FEED } from '../data/curatedEnrichments';
import type { AnimeRecord, NewsItem, PlatformName } from '../types/anime';
import { fetchLiveAiringAndUpcoming } from './animeApi';

const AUTOPILOT_CACHE_KEY = 'animepulse_live_cache_v4';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 min freshness window

export interface AutopilotSnapshot {
  news: NewsItem[];
  ongoing: AnimeRecord[];
  upcoming: AnimeRecord[];
  trendingNow: AnimeRecord[];
  syncedAt: number;
  liveSourcesCount: number;
}

interface Rss2JsonResponse {
  status: string;
  items?: Array<{
    title: string;
    pubDate?: string;
    link?: string;
    author?: string;
    categories?: string[];
    thumbnail?: string;
    description?: string;
    content?: string;
    enclosure?: { link?: string } | unknown[];
  }>;
}

const RSS_FEEDS: Array<{ url: string; source: string; defaultPlatform: PlatformName }> = [
  {
    url: 'https://api.rss2json.com/v1/api.json?rss_url=https://www.animenewsnetwork.com/all/rss.xml',
    source: 'Anime News Network',
    defaultPlatform: 'Crunchyroll',
  },
  {
    url: 'https://api.rss2json.com/v1/api.json?rss_url=https://myanimelist.net/rss/news.xml',
    source: 'MyAnimeList Wire',
    defaultPlatform: 'Crunchyroll',
  },
  {
    url: 'https://api.rss2json.com/v1/api.json?rss_url=https://animecorner.me/feed/',
    source: 'Anime Corner',
    defaultPlatform: 'Crunchyroll',
  },
];

function stripHtml(raw = ''): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyNewsCategory(title: string, summary: string): NewsItem['category'] {
  const txt = `${title} ${summary}`.toLowerCase();
  if (/upcoming|2027|2028|announced|teaser|trailer|premiere|spring|summer|adaptation/.test(txt)) {
    return 'Upcoming';
  }
  if (/episode|simulcast|airing|stream|season \d|opening|ending|broadcast/.test(txt)) {
    return 'Ongoing';
  }
  if (/netflix|crunchyroll|prime|hotstar|hidive|blu-ray|box office/.test(txt)) {
    return 'Industry';
  }
  return 'Premiere';
}

function detectPlatforms(text: string, fallback: PlatformName): PlatformName[] {
  const found: PlatformName[] = [];
  if (/crunchyroll/i.test(text)) found.push('Crunchyroll');
  if (/netflix/i.test(text)) found.push('Netflix');
  if (/prime video|amazon/i.test(text)) found.push('Prime Video');
  if (/hotstar|jiohotstar|disney/i.test(text)) found.push('JioHotstar');
  if (/hulu/i.test(text)) found.push('Hulu');
  if (/hidive/i.test(text)) found.push('HIDIVE');
  return found.length > 0 ? found : [fallback];
}

function extractTitleCandidate(headline: string): string | null {
  const quoted = headline.match(/['"‘“]([^'"’”]{3,42})['"’”]/);
  if (quoted?.[1]) return quoted[1];

  const cleaned = headline
    .replace(/\b(TV Anime|Anime|Season \d+|Film|Movie|Video|Trailer|Visual|Teaser|Reveals|Gets|Announced|New)\b.*/i, '')
    .replace(/[:\-–|].*$/, '')
    .trim();

  if (cleaned.length >= 4 && cleaned.length <= 42) return cleaned;
  return null;
}

function matchFromKnownPool(headline: string, pool: AnimeRecord[]): AnimeRecord | undefined {
  const lower = headline.toLowerCase();
  return pool.find((anime) => {
    const t = anime.title.toLowerCase();
    const r = anime.romajiTitle.toLowerCase();
    return (t.length >= 4 && lower.includes(t)) || (r.length >= 4 && lower.includes(r));
  });
}

async function hydrateMissingNewsImages(
  items: NewsItem[],
  pool: AnimeRecord[]
): Promise<NewsItem[]> {
  const candidates = new Map<number, string>();
  items.forEach((item, idx) => {
    if (!item.imageUrl) {
      const candidate = extractTitleCandidate(item.title);
      if (candidate) candidates.set(idx, candidate);
    }
  });

  if (candidates.size > 0) {
    try {
      const entries = Array.from(candidates.entries()).slice(0, 6);
      const queryParts = entries.map(
        ([idx, q]) =>
          `n${idx}: Page(page: 1, perPage: 1) { media(search: ${JSON.stringify(q)}, type: ANIME, sort: POPULARITY_DESC) { id title { english romaji } bannerImage coverImage { extraLarge } } }`
      );
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `query { ${queryParts.join('\n')} }` }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data?: Record<string, { media?: AniListMediaRaw[] }>;
        };
        for (const [idx] of entries) {
          const hit = json.data?.[`n${idx}`]?.media?.[0];
          if (hit) {
            items[idx].imageUrl = hit.bannerImage || hit.coverImage?.extraLarge || '';
            items[idx].relatedAnimeId = hit.id;
            items[idx].relatedAnimeTitle = hit.title.english || hit.title.romaji || undefined;
          }
        }
      }
    } catch {
      // Fallback to pool artwork below
    }
  }

  // Guarantee every single news item has a verified high-res anime image
  const fallbackImages = pool
    .map((a) => a.bannerImage || a.coverImage)
    .filter((u) => Boolean(u));

  return items.map((item, idx) => ({
    ...item,
    imageUrl: item.imageUrl || fallbackImages[idx % Math.max(1, fallbackImages.length)] || '',
  }));
}

function buildAutoBulletinsFromAnime(ongoing: AnimeRecord[], upcoming: AnimeRecord[]): NewsItem[] {
  const bulletins: NewsItem[] = [];
  ongoing.slice(0, 3).forEach((a) => {
    const nextEp = a.nextAiringEpisode?.episode;
    bulletins.push({
      id: `auto-ongoing-${a.id}`,
      title: nextEp
        ? `${a.title} — Episode ${nextEp} Inbound & Trending Worldwide`
        : `${a.title} Surges Among Live Seasonal Simulcasts`,
      category: 'Ongoing',
      dateLabel: 'Live • Airing',
      seasonTag: a.season && a.seasonYear ? `${a.season} ${a.seasonYear}` : 'ONGOING',
      summary: a.synopsis.slice(0, 170) + (a.synopsis.length > 170 ? '...' : ''),
      fullContent: a.synopsis,
      author: `${a.studio} Broadcast Wire`,
      tags: a.genres.slice(0, 4),
      imageUrl: a.bannerImage || a.coverImage,
      articleUrl: a.streamingSources[0]?.url,
      platforms: a.streamingSources.slice(0, 2).map((s) => s.platform),
      relatedAnimeId: a.id,
      relatedAnimeTitle: a.title,
      highlightBadge: `${a.communityScore.toFixed(1)} SCORE`,
      sourceLabel: 'AnimePulse Live Radar',
      isLiveFetched: true,
    });
  });

  upcoming.slice(0, 2).forEach((a) => {
    bulletins.push({
      id: `auto-upcoming-${a.id}`,
      title: `Upcoming Premiere Alert: ${a.title} Draws ${(a.planningToWatch || a.totalViewers).toLocaleString()} Watchlist Trackers`,
      category: 'Upcoming',
      dateLabel: 'Live • Upcoming',
      seasonTag: a.season && a.seasonYear ? `${a.season} ${a.seasonYear}` : 'UPCOMING',
      summary: a.synopsis.slice(0, 170) + (a.synopsis.length > 170 ? '...' : ''),
      fullContent: a.synopsis,
      author: `${a.studio} Preview Desk`,
      tags: a.genres.slice(0, 4),
      imageUrl: a.bannerImage || a.coverImage,
      articleUrl: a.streamingSources[0]?.url,
      platforms: a.streamingSources.slice(0, 2).map((s) => s.platform),
      relatedAnimeId: a.id,
      relatedAnimeTitle: a.title,
      highlightBadge: 'ANTICIPATED',
      sourceLabel: 'AnimePulse Upcoming Wire',
      isLiveFetched: true,
    });
  });

  return bulletins;
}

export function loadAutopilotCache(): AutopilotSnapshot | null {
  try {
    const raw = localStorage.getItem(AUTOPILOT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AutopilotSnapshot;
    if (!parsed || !Array.isArray(parsed.news)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveAutopilotCache(snapshot: AutopilotSnapshot): void {
  try {
    localStorage.setItem(AUTOPILOT_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota issues
  }
}

export async function runAutopilotSync(force = false): Promise<AutopilotSnapshot> {
  const cached = loadAutopilotCache();
  if (!force && cached && Date.now() - cached.syncedAt < CACHE_TTL_MS) {
    return cached;
  }

  let ongoing: AnimeRecord[] = [];
  let upcoming: AnimeRecord[] = [];

  try {
    const liveData = await fetchLiveAiringAndUpcoming();
    ongoing = liveData.ongoing;
    upcoming = liveData.upcoming;
  } catch {
    ongoing = CURATED_ANIME_CATALOG.filter((a) => a.status === 'RELEASING').slice(0, 6);
    upcoming = [];
  }

  const combinedPool = [...ongoing, ...upcoming, ...CURATED_ANIME_CATALOG];
  const liveNews: NewsItem[] = [];
  let liveSourcesCount = ongoing.length > 0 ? 1 : 0;

  // Fetch live RSS feeds in parallel
  const feedResults = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url);
      if (!res.ok) throw new Error('Feed error');
      const data = (await res.json()) as Rss2JsonResponse;
      return { feed, items: data.items ?? [] };
    })
  );

  const seenTitles = new Set<string>();
  for (const result of feedResults) {
    if (result.status !== 'fulfilled') continue;
    liveSourcesCount += 1;
    const { feed, items } = result.value;

    for (const rawItem of items.slice(0, 5)) {
      const title = stripHtml(rawItem.title);
      if (!title || seenTitles.has(title.toLowerCase())) continue;
      seenTitles.add(title.toLowerCase());

      const rawBody = stripHtml(rawItem.content || rawItem.description || '');
      const fullContent = rawBody || 'Latest anime industry update synced by AnimePulse.';
      const summary = fullContent;
      const matched = matchFromKnownPool(title, combinedPool);
      const enclosureUrl =
        !Array.isArray(rawItem.enclosure) && rawItem.enclosure?.link ? rawItem.enclosure.link : '';

      const pubDate = rawItem.pubDate
        ? new Date(rawItem.pubDate.replace(' ', 'T') + 'Z').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Live Dispatch';

      liveNews.push({
        id: `rss-${feed.source}-${title.slice(0, 24)}-${liveNews.length}`,
        title,
        category: classifyNewsCategory(title, summary),
        dateLabel: `${pubDate} • Live`,
        seasonTag: feed.source.toUpperCase(),
        summary: summary.slice(0, 210) + (summary.length > 210 ? '...' : ''),
        fullContent,
        author: rawItem.author ? stripHtml(rawItem.author) : feed.source,
        tags: (rawItem.categories ?? []).slice(0, 4),
        imageUrl: rawItem.thumbnail || enclosureUrl || matched?.bannerImage || matched?.coverImage || '',
        articleUrl: rawItem.link,
        platforms: detectPlatforms(`${title} ${summary}`, feed.defaultPlatform),
        relatedAnimeId: matched?.id,
        relatedAnimeTitle: matched?.title,
        highlightBadge: 'LIVE WIRE',
        sourceLabel: feed.source,
        isLiveFetched: true,
      });
    }
  }

  const autoBulletins = buildAutoBulletinsFromAnime(ongoing, upcoming);
  const hydratedRss = await hydrateMissingNewsImages(liveNews, combinedPool);

  // Merge live RSS + live anime bulletins + curated editorial dispatches (guaranteed rich feed)
  const mergedNews = [...hydratedRss, ...autoBulletins, ...ANIME_NEWS_FEED].slice(0, 18);

  const trendingNow = ongoing.length > 0 ? ongoing : CURATED_ANIME_CATALOG.slice(0, 10);

  const snapshot: AutopilotSnapshot = {
    news: mergedNews,
    ongoing,
    upcoming,
    trendingNow,
    syncedAt: Date.now(),
    liveSourcesCount,
  };

  saveAutopilotCache(snapshot);
  return snapshot;
}

// Helper for unit testing normalization cleanly
export function normalizeMediaQuick(raw: AniListMediaRaw): AnimeRecord {
  return normalizeAniListMedia(raw);
}
