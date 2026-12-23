import { normalizeSeedItem, rankEpisodesList, type SeedItemRaw } from './catalogBuilder';
import rawSeed from './curatedBase.json';
import type { AnimeRecord, EpisodeMetric } from '../types/anime';

const rawList = rawSeed as unknown as SeedItemRaw[];

export const CURATED_ANIME_CATALOG: AnimeRecord[] = rawList.map((item) =>
  normalizeSeedItem(item)
);

export function findAnimeInCatalog(
  id: number,
  extraPool: AnimeRecord[] = []
): AnimeRecord | undefined {
  return (
    CURATED_ANIME_CATALOG.find((a) => a.id === id) ??
    extraPool.find((a) => a.id === id)
  );
}

interface RawArchivedEpisode {
  id: number;
  season: number;
  number: number;
  name: string;
  airdate?: string | null;
  rating?: number | null;
}

let archivePromise: Promise<Record<string, RawArchivedEpisode[]>> | null = null;

export async function loadCuratedEpisodes(animeId: number): Promise<EpisodeMetric[]> {
  if (!archivePromise) {
    archivePromise = import('./episodesArchive.json').then(
      (m) => m.default as unknown as Record<string, RawArchivedEpisode[]>
    );
  }
  const archive = await archivePromise;
  const list = archive[String(animeId)];
  if (!list || list.length === 0) return [];

  const mapped: EpisodeMetric[] = list.map((ep, idx) => ({
    number: ep.season > 1 ? idx + 1 : ep.number,
    season: ep.season,
    title: ep.name,
    rating: ep.rating ?? null,
    airdate: ep.airdate ?? null,
    isEstimated: false,
  }));
  return rankEpisodesList(mapped);
}
