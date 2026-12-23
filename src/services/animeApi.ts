import { loadCuratedEpisodes } from '../data/catalog';
import { normalizeAniListMedia, rankEpisodesList, type AniListMediaRaw } from '../data/catalogBuilder';
import type { AnimeRecord, AnimeStatus, EpisodeMetric } from '../types/anime';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const TVMAZE_ENDPOINT = 'https://api.tvmaze.com';

const MEDIA_CARD_FIELDS = `
  id
  idMal
  title { romaji english native }
  format
  status
  description(asHtml: false)
  season
  seasonYear
  episodes
  duration
  coverImage { extraLarge large color }
  bannerImage
  genres
  tags { name rank isMediaSpoiler }
  averageScore
  meanScore
  popularity
  favourites
  studios(isMain: true) { nodes { name } }
  trailer { id site thumbnail }
  externalLinks { site url color }
  nextAiringEpisode { episode airingAt timeUntilAiring }
  rankings { rank type context season year allTime }
  stats {
    statusDistribution { status amount }
  }
`;

export interface UniversalSearchParams {
  page?: number;
  perPage?: number;
  search?: string;
  genres?: string[];
  status?: AnimeStatus | 'ALL';
  sort?: 'POPULARITY_DESC' | 'SCORE_DESC' | 'TRENDING_DESC' | 'START_DATE_DESC';
  minScore?: number; // 0-10
  underratedOnly?: boolean;
}

export interface UniversalSearchResult {
  items: AnimeRecord[];
  total: number;
  hasNextPage: boolean;
  currentPage: number;
}

const searchCache = new Map<string, UniversalSearchResult>();
const episodeCache = new Map<number, EpisodeMetric[]>();
let rateLimitedUntil = 0;

async function postAniList<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  if (Date.now() < rateLimitedUntil) {
    throw new Error('AniList cooling down from rate limit');
  }

  const res = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  if (res.status === 429) {
    const retrySec = Number(res.headers.get('retry-after') || '15');
    rateLimitedUntil = Date.now() + retrySec * 1000;
    throw new Error(`AniList rate limit (${retrySec}s)`);
  }

  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data as T;
}

export async function fetchUniversalAnimePage(
  params: UniversalSearchParams
): Promise<UniversalSearchResult> {
  const cacheKey = JSON.stringify(params);
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const page = params.page ?? 1;
  const perPage = params.perPage ?? 20;
  const sort = params.sort ?? 'POPULARITY_DESC';

  const variables: Record<string, unknown> = {
    page,
    perPage,
    sort: [sort],
  };

  if (params.search && params.search.trim().length > 0) {
    variables.search = params.search.trim();
  }
  if (params.genres && params.genres.length > 0) {
    variables.genre_in = params.genres;
  }
  if (params.status && params.status !== 'ALL') {
    variables.status = params.status;
  }
  if (params.minScore && params.minScore > 0) {
    variables.averageScore_greater = Math.round(params.minScore * 10) - 1;
  }
  if (params.underratedOnly) {
    variables.averageScore_greater = Math.max(77, Number(variables.averageScore_greater ?? 77));
    variables.popularity_lesser = 230000;
  }

  const query = `
    query (
      $page: Int,
      $perPage: Int,
      $search: String,
      $genre_in: [String],
      $status: MediaStatus,
      $sort: [MediaSort],
      $averageScore_greater: Int,
      $popularity_lesser: Int
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage hasNextPage }
        media(
          type: ANIME,
          isAdult: false,
          search: $search,
          genre_in: $genre_in,
          status: $status,
          sort: $sort,
          averageScore_greater: $averageScore_greater,
          popularity_lesser: $popularity_lesser
        ) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  const data = await postAniList<{
    Page: {
      pageInfo: { total: number; currentPage: number; hasNextPage: boolean };
      media: AniListMediaRaw[];
    };
  }>(query, variables);

  const result: UniversalSearchResult = {
    items: (data.Page.media ?? []).map((m) => normalizeAniListMedia(m)),
    total: data.Page.pageInfo.total ?? 0,
    hasNextPage: Boolean(data.Page.pageInfo.hasNextPage),
    currentPage: data.Page.pageInfo.currentPage ?? page,
  };

  searchCache.set(cacheKey, result);
  return result;
}

export async function fetchLiveAiringAndUpcoming(): Promise<{
  ongoing: AnimeRecord[];
  upcoming: AnimeRecord[];
}> {
  const query = `
    query {
      ongoing: Page(page: 1, perPage: 10) {
        media(type: ANIME, isAdult: false, status: RELEASING, sort: TRENDING_DESC) {
          ${MEDIA_CARD_FIELDS}
        }
      }
      upcoming: Page(page: 1, perPage: 10) {
        media(type: ANIME, isAdult: false, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) {
          ${MEDIA_CARD_FIELDS}
        }
      }
    }
  `;

  const data = await postAniList<{
    ongoing: { media: AniListMediaRaw[] };
    upcoming: { media: AniListMediaRaw[] };
  }>(query);

  return {
    ongoing: (data.ongoing.media ?? []).map((m) => normalizeAniListMedia(m)),
    upcoming: (data.upcoming.media ?? []).map((m) => normalizeAniListMedia(m)),
  };
}

export async function fetchLiveEpisodesForAnime(anime: AnimeRecord): Promise<{
  episodes: EpisodeMetric[];
  imdbId: string | null;
  tvmazeRating: number | null;
}> {
  if (anime.isCurated) {
    const archived = await loadCuratedEpisodes(anime.id);
    if (archived.length > 0) {
      return {
        episodes: archived,
        imdbId: anime.imdbId ?? null,
        tvmazeRating: anime.tvmazeRating ?? null,
      };
    }
    if (anime.episodeMetrics.length > 0) {
      return {
        episodes: anime.episodeMetrics,
        imdbId: anime.imdbId ?? null,
        tvmazeRating: anime.tvmazeRating ?? null,
      };
    }
  }

  const cached = episodeCache.get(anime.id);
  if (cached) {
    return {
      episodes: cached,
      imdbId: anime.imdbId ?? null,
      tvmazeRating: anime.tvmazeRating ?? null,
    };
  }

  try {
    const queryTitle = anime.title || anime.romajiTitle;
    const res = await fetch(
      `${TVMAZE_ENDPOINT}/singlesearch/shows?q=${encodeURIComponent(queryTitle)}&embed=episodes`
    );
    if (!res.ok) {
      return { episodes: anime.episodeMetrics, imdbId: anime.imdbId ?? null, tvmazeRating: null };
    }
    const data = await res.json();
    const rawEps = (data._embedded?.episodes ?? []) as Array<{
      number: number | null;
      season: number;
      name: string;
      airdate?: string | null;
      rating?: { average?: number | null };
      summary?: string | null;
    }>;

    const mapped: EpisodeMetric[] = rawEps
      .filter((e) => e.number !== null)
      .slice(0, 120)
      .map((e, idx) => ({
        number: e.season > 1 ? idx + 1 : (e.number ?? idx + 1),
        season: e.season,
        title: e.name,
        rating: e.rating?.average ?? null,
        airdate: e.airdate ?? null,
        summary: e.summary ? e.summary.replace(/<[^>]+>/g, '').trim() : '',
        isEstimated: false,
      }));

    const ranked = rankEpisodesList(mapped);
    episodeCache.set(anime.id, ranked);
    return {
      episodes: ranked,
      imdbId: data.externals?.imdb ?? anime.imdbId ?? null,
      tvmazeRating: data.rating?.average ?? null,
    };
  } catch {
    return { episodes: anime.episodeMetrics, imdbId: anime.imdbId ?? null, tvmazeRating: null };
  }
}
