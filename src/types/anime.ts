export type AnimeStatus = 'FINISHED' | 'RELEASING' | 'NOT_YET_RELEASED' | 'CANCELLED' | 'HIATUS';

export type PlatformName =
  | 'Crunchyroll'
  | 'Netflix'
  | 'Prime Video'
  | 'JioHotstar'
  | 'Hulu'
  | 'HIDIVE'
  | 'Disney+'
  | 'YouTube';

export interface StreamingSource {
  platform: PlatformName;
  url: string;
  verifiedDirect: boolean;
  regionHint?: string;
}

export interface EpisodeMetric {
  number: number;
  season?: number;
  title: string;
  rating: number | null;
  airdate?: string | null;
  summary?: string;
  rank?: number;
  isEstimated?: boolean;
}

export interface BoomPoint {
  label: string;
  hypeIndex: number; // 0-100 normalized boom velocity
  activeViewers: number;
}

export interface UserExperienceMetrics {
  completionRate: number; // % of watchers who finished
  bingeIndex: number; // 0-100 pacing & retention
  rewatchAppeal: number; // 0-100
  emotionalImpact: number; // 0-100
  complexity: number; // 0-100
  underratedIndex: number; // 0-100 (high quality vs lower mainstream visibility)
}

export interface AnimeRecord {
  id: number; // AniList ID
  malId?: number | null;
  imdbId?: string | null;
  title: string;
  romajiTitle: string;
  nativeTitle?: string | null;
  format: string;
  status: AnimeStatus;
  season?: string | null;
  seasonYear?: number | null;
  episodes: number | null;
  duration: number | null;
  studio: string;
  synopsis: string;
  genres: string[];
  tags: string[];
  coverImage: string;
  bannerImage: string | null;
  accentColor: string;
  trailerUrl?: string | null;

  // Ratings
  imdbRating: number | null; // Verified IMDb score when present
  ratingSource: 'IMDb' | 'AniList/MAL';
  communityScore: number; // 0-10 normalized AniList score
  tvmazeRating?: number | null;

  // Viewership & Boom Peak
  totalViewers: number; // Total viewers tracked
  completedViewers: number;
  currentlyWatching: number;
  planningToWatch: number;
  favourites: number;
  boomPeakLabel: string;
  boomPeakScore: number; // 0-100 peak hype index
  boomPeakViewers: number;
  boomCurve: BoomPoint[];
  allTimeRank?: number | null;
  popularityRank?: number | null;

  // Underrated & UX telemetry
  isUnderratedGem: boolean;
  ux: UserExperienceMetrics;
  vibeTags: string[];

  // Episode-wise data
  episodeMetrics: EpisodeMetric[];

  // Streaming & Airing
  streamingSources: StreamingSource[];
  nextAiringEpisode?: {
    episode: number;
    airingAt: number;
    timeUntilAiring: number;
  } | null;

  isCurated: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  category: 'Ongoing' | 'Upcoming' | 'Industry' | 'Premiere';
  dateLabel: string;
  seasonTag: string;
  summary: string;
  fullContent?: string;
  author?: string;
  tags?: string[];
  imageUrl: string;
  articleUrl?: string;
  platforms: PlatformName[];
  relatedAnimeTitle?: string;
  relatedAnimeId?: number;
  highlightBadge: string;
  sourceLabel: string;
  isLiveFetched?: boolean;
}

export type WeekDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface ScheduleEntry {
  id: string;
  animeId: number;
  title: string;
  coverImage: string;
  primaryGenre: string;
  genres: string[];
  day: WeekDay;
  slotLabel: string; // e.g. "Night Shift • 21:00"
  episodesPerSession: number;
  watchedEpisodes: number;
  totalEpisodes: number;
  imdbOrScore: number;
  ratingSource: 'IMDb' | 'AniList/MAL';
  streamingSources: StreamingSource[];
  addedAt: number;
}

export interface OraclePreferences {
  mood: 'mind-bending' | 'adrenaline' | 'emotional' | 'chill-cozy' | 'dark-paradox' | 'epic-journey';
  genres: string[];
  underratedMode: 'any' | 'gems-only' | 'mainstream-titans';
  lengthPref: 'any' | 'short-binge' | 'mid-series' | 'long-saga';
  minRating: number;
  platformFilter: PlatformName | 'Any';
}
