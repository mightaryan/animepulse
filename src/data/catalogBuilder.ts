import { CURATED_ENRICHMENTS, type CuratedEnrichment } from './curatedEnrichments';
import { normalizeExternalLinksToSources } from '../services/streamingLocator';
import type {
  AnimeRecord,
  AnimeStatus,
  BoomPoint,
  EpisodeMetric,
  UserExperienceMetrics,
} from '../types/anime';

export interface AniListMediaRaw {
  id: number;
  idMal?: number | null;
  title: { romaji?: string | null; english?: string | null; native?: string | null };
  format?: string | null;
  status?: AnimeStatus | null;
  description?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  episodes?: number | null;
  duration?: number | null;
  coverImage?: { extraLarge?: string | null; large?: string | null; color?: string | null } | null;
  bannerImage?: string | null;
  genres?: string[] | null;
  tags?: Array<{ name: string; rank?: number; isMediaSpoiler?: boolean }> | null;
  averageScore?: number | null;
  meanScore?: number | null;
  popularity?: number | null;
  favourites?: number | null;
  studios?: { nodes?: Array<{ name: string }> | null } | null;
  trailer?: { id?: string; site?: string; thumbnail?: string } | null;
  externalLinks?: Array<{ site: string; url: string; color?: string }> | null;
  nextAiringEpisode?: { episode: number; airingAt: number; timeUntilAiring: number } | null;
  rankings?: Array<{
    rank: number;
    type: 'RATED' | 'POPULAR';
    context: string;
    season?: string | null;
    year?: number | null;
    allTime?: boolean;
  }> | null;
  stats?: {
    statusDistribution?: Array<{ status: string; amount: number }> | null;
  } | null;
  trends?: {
    nodes?: Array<{
      date: number;
      trending: number;
      averageScore?: number | null;
      popularity?: number | null;
      inProgress?: number | null;
    }> | null;
  } | null;
}

export interface TVmazeSeedRaw {
  tvmazeId?: number;
  imdbId?: string | null;
  tvmazeRating?: number | null;
  episodes?: Array<{
    id: number;
    season: number;
    number: number;
    name: string;
    airdate?: string | null;
    rating?: number | null;
    summary?: string;
  }>;
}

export interface SeedItemRaw {
  spec: {
    key: string;
    query: string;
    imdb: number;
    underrated: boolean;
    platforms: string[];
  };
  media: AniListMediaRaw;
  tv: TVmazeSeedRaw | null;
}

function cleanSynopsis(raw?: string | null): string {
  if (!raw) return 'Synopsis telemetry unavailable for this entry.';
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeStatusBreakdown(media: AniListMediaRaw) {
  const dist = media.stats?.statusDistribution ?? [];
  const get = (status: string) => dist.find((d) => d.status === status)?.amount ?? 0;
  const completed = get('COMPLETED');
  const current = get('CURRENT');
  const planning = get('PLANNING');
  const dropped = get('DROPPED');
  const paused = get('PAUSED');
  const totalFromDist = completed + current + planning + dropped + paused;
  const popularity = media.popularity ?? 0;
  const totalViewers = Math.max(popularity, totalFromDist);

  const finishedSample = completed + dropped + paused;
  const completionRate =
    finishedSample > 50
      ? Math.min(97, Math.max(48, Math.round((completed / finishedSample) * 100)))
      : Math.min(92, Math.max(62, Math.round((media.averageScore ?? 78) * 0.96)));

  return { totalViewers, completed, current, planning, completionRate };
}

function buildBoomData(
  media: AniListMediaRaw,
  totalViewers: number,
  enrichment?: CuratedEnrichment
): { boomPeakLabel: string; boomPeakScore: number; boomPeakViewers: number; boomCurve: BoomPoint[] } {
  const trendNodes = [...(media.trends?.nodes ?? [])]
    .filter((n) => n.date)
    .sort((a, b) => a.date - b.date);

  if (trendNodes.length >= 3) {
    const maxTrend = Math.max(...trendNodes.map((n) => n.trending || 1), 1);
    const maxInProg = Math.max(...trendNodes.map((n) => n.inProgress || 1), 1);
    const peakNode = trendNodes.reduce((best, cur) => (cur.trending > best.trending ? cur : best), trendNodes[0]);
    const peakDate = new Date(peakNode.date * 1000);
    const monthYear = peakDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    const boomCurve: BoomPoint[] = trendNodes.map((n) => {
      const d = new Date(n.date * 1000);
      const velocity = Math.round(((n.trending / maxTrend) * 0.65 + ((n.inProgress ?? 0) / maxInProg) * 0.35) * 100);
      return {
        label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        hypeIndex: Math.max(22, Math.min(100, velocity)),
        activeViewers: n.inProgress ?? Math.round(totalViewers * 0.08),
      };
    });

    const boomPeakScore = Math.min(
      99,
      Math.max(58, Math.round(Math.log10(Math.max(100, peakNode.trending * 65 + totalViewers * 0.12)) * 16.5))
    );
    const boomPeakViewers = Math.max(peakNode.inProgress ?? 0, Math.round(totalViewers * 0.24));

    return {
      boomPeakLabel: enrichment?.boomEraNote ?? `Surge Peak • ${monthYear}`,
      boomPeakScore,
      boomPeakViewers,
      boomCurve,
    };
  }

  // Fallback structured curve from release year + popularity
  const year = media.seasonYear ?? 2022;
  const basePeak = Math.min(96, Math.max(54, Math.round(Math.log10(Math.max(1000, totalViewers)) * 15)));
  const boomCurve: BoomPoint[] = [
    { label: `${year} Debut`, hypeIndex: Math.round(basePeak * 0.62), activeViewers: Math.round(totalViewers * 0.12) },
    { label: 'Mid-Run', hypeIndex: Math.round(basePeak * 0.78), activeViewers: Math.round(totalViewers * 0.18) },
    { label: 'Climax', hypeIndex: basePeak, activeViewers: Math.round(totalViewers * 0.28) },
    { label: 'Post-Run', hypeIndex: Math.round(basePeak * 0.71), activeViewers: Math.round(totalViewers * 0.15) },
  ];

  return {
    boomPeakLabel: enrichment?.boomEraNote ?? `${media.season ?? 'Season'} ${year} Peak`,
    boomPeakScore: basePeak,
    boomPeakViewers: Math.round(totalViewers * 0.26),
    boomCurve,
  };
}

export function rankEpisodesList(episodes: EpisodeMetric[]): EpisodeMetric[] {
  const scored = [...episodes].filter((e) => e.rating !== null);
  scored.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.number - b.number);
  const rankMap = new Map<number, number>();
  scored.forEach((ep, idx) => rankMap.set(ep.number, idx + 1));

  return episodes.map((ep) => ({
    ...ep,
    rank: rankMap.get(ep.number),
  }));
}

function buildEpisodeMetrics(
  media: AniListMediaRaw,
  tv: TVmazeSeedRaw | null,
  enrichment?: CuratedEnrichment
): EpisodeMetric[] {
  if (tv?.episodes && tv.episodes.length > 0) {
    const mapped: EpisodeMetric[] = tv.episodes.map((ep, idx) => ({
      number: ep.season > 1 ? idx + 1 : ep.number,
      season: ep.season,
      title: ep.name,
      rating: ep.rating ?? null,
      airdate: ep.airdate,
      summary: ep.summary,
      isEstimated: false,
    }));

    if (enrichment?.peakEpisodeOverride) {
      const ov = enrichment.peakEpisodeOverride;
      const existing = mapped.find((m) => m.number === ov.number || m.title.toLowerCase() === ov.title.toLowerCase());
      if (existing) {
        existing.rating = Math.max(existing.rating ?? 0, ov.rating);
      } else {
        mapped.push({
          number: ov.number,
          title: ov.title,
          rating: ov.rating,
          isEstimated: false,
        });
      }
    }

    return rankEpisodesList(mapped);
  }

  if (enrichment?.peakEpisodeOverride) {
    const ov = enrichment.peakEpisodeOverride;
    return rankEpisodesList([
      {
        number: ov.number,
        title: ov.title,
        rating: ov.rating,
        summary: 'Highest-rated milestone episode by IMDb consensus.',
        isEstimated: false,
      },
    ]);
  }

  // Films or shows without TVmaze breakdown
  if (media.format === 'MOVIE') {
    return [
      {
        number: 1,
        title: `${media.title.english || media.title.romaji || 'Feature Film'} (Full Feature)`,
        rating: enrichment?.imdb ?? Number(((media.averageScore ?? 80) / 10).toFixed(1)),
        rank: 1,
        summary: 'Feature-length theatrical anime release.',
        isEstimated: !enrichment?.imdb,
      },
    ];
  }

  return [];
}

function buildUXMetrics(
  media: AniListMediaRaw,
  totalViewers: number,
  completionRate: number,
  score10: number,
  enrichment?: CuratedEnrichment
): UserExperienceMetrics {
  const genres = media.genres ?? [];
  const favRatio = totalViewers > 0 ? Math.min(1, (media.favourites ?? 0) / totalViewers) : 0.05;
  const rewatchAppeal = Math.min(98, Math.max(55, Math.round(score10 * 7.2 + favRatio * 185)));
  const bingeIndex = Math.min(
    99,
    Math.max(
      58,
      Math.round(
        completionRate * 0.62 +
          (genres.includes('Thriller') || genres.includes('Action') || genres.includes('Mystery') ? 14 : 7) +
          score10 * 2.2
      )
    )
  );
  const emotionalImpact = Math.min(
    99,
    Math.max(
      50,
      Math.round(
        score10 * 7.8 +
          (genres.includes('Drama') || genres.includes('Romance') ? 15 : 4) +
          favRatio * 90
      )
    )
  );
  const complexity = Math.min(
    98,
    Math.max(
      35,
      Math.round(
        48 +
          (genres.includes('Psychological') ? 28 : 0) +
          (genres.includes('Sci-Fi') ? 15 : 0) +
          (genres.includes('Mystery') ? 14 : 0) -
          (genres.includes('Comedy') ? 10 : 0)
      )
    )
  );

  // Underrated index: high rating combined with lower mainstream viewer count
  const popPenalty = Math.max(0, Math.log10(Math.max(10_000, totalViewers)) - 4.2) * 26;
  const computedUnderrated = Math.min(
    98,
    Math.max(12, Math.round((score10 - 6.8) * 32 - popPenalty + (enrichment?.underrated ? 24 : 0)))
  );

  return {
    completionRate,
    bingeIndex,
    rewatchAppeal,
    emotionalImpact,
    complexity,
    underratedIndex: computedUnderrated,
  };
}

export function normalizeSeedItem(seed: SeedItemRaw): AnimeRecord {
  const enrichment = CURATED_ENRICHMENTS[seed.spec.key];
  return normalizeAniListMedia(seed.media, seed.tv, enrichment, seed.spec.key);
}

export function normalizeAniListMedia(
  media: AniListMediaRaw,
  tv: TVmazeSeedRaw | null = null,
  enrichment?: CuratedEnrichment,
  _key?: string
): AnimeRecord {
  const title = media.title.english || media.title.romaji || 'Unknown Anime';
  const romajiTitle = media.title.romaji || title;
  const communityScore = Number((((media.averageScore ?? media.meanScore ?? 75) as number) / 10).toFixed(1));
  const imdbRating = enrichment?.imdb ?? null;
  const effectiveScore = imdbRating ?? communityScore;

  const { totalViewers, completed, current, planning, completionRate } = computeStatusBreakdown(media);
  const boom = buildBoomData(media, totalViewers, enrichment);
  const ux = buildUXMetrics(media, totalViewers, completionRate, effectiveScore, enrichment);

  const allTimeRank =
    media.rankings?.find((r) => r.allTime && r.type === 'RATED')?.rank ?? null;
  const popularityRank =
    media.rankings?.find((r) => r.allTime && r.type === 'POPULAR')?.rank ?? null;

  const streamingSources = normalizeExternalLinksToSources(
    title,
    media.externalLinks ?? undefined,
    enrichment?.platforms
  );

  const trailerUrl =
    media.trailer?.site === 'youtube' && media.trailer.id
      ? `https://www.youtube.com/watch?v=${media.trailer.id}`
      : null;

  const isUnderratedGem =
    Boolean(enrichment?.underrated) ||
    (effectiveScore >= 7.8 && totalViewers < 240_000 && ux.underratedIndex >= 64);

  const tags = (media.tags ?? [])
    .filter((t) => !t.isMediaSpoiler)
    .slice(0, 6)
    .map((t) => t.name);

  return {
    id: media.id,
    malId: media.idMal ?? null,
    imdbId: tv?.imdbId ?? null,
    title,
    romajiTitle,
    nativeTitle: media.title.native ?? null,
    format: media.format ?? 'TV',
    status: (media.status as AnimeStatus) ?? 'FINISHED',
    season: media.season ?? null,
    seasonYear: media.seasonYear ?? null,
    episodes: media.episodes ?? null,
    duration: media.duration ?? null,
    studio: media.studios?.nodes?.[0]?.name ?? 'Independent Studio',
    synopsis: cleanSynopsis(media.description),
    genres: media.genres ?? [],
    tags,
    coverImage: media.coverImage?.extraLarge || media.coverImage?.large || '',
    bannerImage: media.bannerImage ?? null,
    accentColor: media.coverImage?.color || '#00f0ff',
    trailerUrl,
    imdbRating,
    ratingSource: imdbRating !== null ? 'IMDb' : 'AniList/MAL',
    communityScore,
    tvmazeRating: tv?.tvmazeRating ?? null,
    totalViewers,
    completedViewers: completed,
    currentlyWatching: current,
    planningToWatch: planning,
    favourites: media.favourites ?? 0,
    boomPeakLabel: boom.boomPeakLabel,
    boomPeakScore: boom.boomPeakScore,
    boomPeakViewers: boom.boomPeakViewers,
    boomCurve: boom.boomCurve,
    allTimeRank,
    popularityRank,
    isUnderratedGem,
    ux,
    vibeTags: enrichment?.vibeTags ?? tags.slice(0, 3).map((t) => t.toLowerCase()),
    episodeMetrics: buildEpisodeMetrics(media, tv, enrichment),
    streamingSources,
    nextAiringEpisode: media.nextAiringEpisode ?? null,
    isCurated: Boolean(enrichment),
  };
}
