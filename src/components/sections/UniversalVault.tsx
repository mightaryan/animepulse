import { Filter, Globe, Heart, Loader2, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fetchUniversalAnimePage } from '../../services/animeApi';
import type { AnimeRecord, AnimeStatus, PlatformName } from '../../types/anime';
import { HoloCard3D } from '../ui/HoloCard3D';

const GENRE_OPTIONS = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mecha',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

const PLATFORM_OPTIONS: Array<PlatformName | 'All'> = [
  'All',
  'Crunchyroll',
  'Netflix',
  'Prime Video',
  'JioHotstar',
  'Hulu',
  'HIDIVE',
];

interface UniversalVaultProps {
  curatedCatalog: AnimeRecord[];
  favoriteIds: number[];
  compareIds: number[];
  initialFilter?: {
    underrated?: boolean;
    favorites?: boolean;
    genre?: string;
    platform?: string;
    query?: string;
  } | null;
  onInspect: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  onToggleFavorite: (anime: AnimeRecord) => void;
  onToggleCompare: (anime: AnimeRecord) => void;
}

export function UniversalVault({
  curatedCatalog,
  favoriteIds,
  compareIds,
  initialFilter,
  onInspect,
  onQuickSchedule,
  onToggleFavorite,
  onToggleCompare,
}: UniversalVaultProps) {
  const [search, setSearch] = useState(initialFilter?.query ?? '');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(
    initialFilter?.genre ? [initialFilter.genre] : []
  );
  const [underratedOnly, setUnderratedOnly] = useState(Boolean(initialFilter?.underrated));
  const [favoritesOnly, setFavoritesOnly] = useState(Boolean(initialFilter?.favorites));
  const [minRating, setMinRating] = useState(7.0);
  const [platform, setPlatform] = useState<PlatformName | 'All'>(
    (initialFilter?.platform as PlatformName) || 'All'
  );
  const [statusFilter, setStatusFilter] = useState<AnimeStatus | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'rating' | 'viewers' | 'boom' | 'underrated'>('rating');

  const [worldMode, setWorldMode] = useState(false);
  const [liveItems, setLiveItems] = useState<AnimeRecord[]>([]);
  const [liveTotal, setLiveTotal] = useState<number>(0);
  const [livePage, setLivePage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const filteredCurated = useMemo(() => {
    const q = search.trim().toLowerCase();
    return curatedCatalog
      .filter((anime) => {
        if (favoritesOnly && !favoriteIds.includes(anime.id)) return false;
        if (q) {
          const hay = `${anime.title} ${anime.romajiTitle} ${anime.studio} ${anime.genres.join(' ')} ${anime.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (selectedGenres.length > 0 && !selectedGenres.every((g) => anime.genres.includes(g))) {
          return false;
        }
        if (underratedOnly && !anime.isUnderratedGem && anime.ux.underratedIndex < 62) {
          return false;
        }
        const score = anime.imdbRating ?? anime.communityScore;
        if (score < minRating) return false;
        if (statusFilter !== 'ALL' && anime.status !== statusFilter) return false;
        if (platform !== 'All' && !anime.streamingSources.some((s) => s.platform === platform)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'viewers') return b.totalViewers - a.totalViewers;
        if (sortBy === 'boom') return b.boomPeakScore - a.boomPeakScore;
        if (sortBy === 'underrated') return b.ux.underratedIndex - a.ux.underratedIndex;
        return (b.imdbRating ?? b.communityScore) - (a.imdbRating ?? a.communityScore);
      });
  }, [
    curatedCatalog,
    favoritesOnly,
    favoriteIds,
    search,
    selectedGenres,
    underratedOnly,
    minRating,
    statusFilter,
    platform,
    sortBy,
  ]);

  useEffect(() => {
    if (!worldMode && !(search.trim().length >= 2 && filteredCurated.length < 3)) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingLive(true);
      setLiveError(null);
      try {
        const aniSort =
          sortBy === 'viewers'
            ? 'POPULARITY_DESC'
            : sortBy === 'boom'
              ? 'TRENDING_DESC'
              : 'SCORE_DESC';
        const res = await fetchUniversalAnimePage({
          page: livePage,
          perPage: 20,
          search: search.trim() || undefined,
          genres: selectedGenres.length > 0 ? selectedGenres : undefined,
          status: statusFilter,
          sort: aniSort,
          minScore: minRating,
          underratedOnly,
        });
        if (!cancelled) {
          setLiveItems((prev) => (livePage === 1 ? res.items : [...prev, ...res.items]));
          setLiveTotal(res.total);
          setHasNextPage(res.hasNextPage);
        }
      } catch (err) {
        if (!cancelled) {
          setLiveError(err instanceof Error ? err.message : 'Unable to query global anime archive');
        }
      } finally {
        if (!cancelled) setLoadingLive(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    worldMode,
    search,
    filteredCurated.length,
    livePage,
    selectedGenres,
    statusFilter,
    sortBy,
    minRating,
    underratedOnly,
  ]);

  const toggleGenre = (genre: string) => {
    setLivePage(1);
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const resetAllFilters = () => {
    setSearch('');
    setSelectedGenres([]);
    setUnderratedOnly(false);
    setFavoritesOnly(false);
    setMinRating(7.0);
    setPlatform('All');
    setStatusFilter('ALL');
    setSortBy('rating');
    setLivePage(1);
  };

  const showingLive =
    !favoritesOnly && (worldMode || (search.trim().length >= 2 && filteredCurated.length < 3));

  const displayedItems = useMemo(() => {
    if (!showingLive) return filteredCurated;
    const seen = new Set(filteredCurated.map((c) => c.id));
    const extras = liveItems.filter((item) => {
      if (seen.has(item.id)) return false;
      if (platform !== 'All' && !item.streamingSources.some((s) => s.platform === platform)) {
        return false;
      }
      return true;
    });
    return [...filteredCurated, ...extras];
  }, [showingLive, filteredCurated, liveItems, platform]);

  return (
    <section className="space-y-6 animate-pulse-enter">
      <div className="glass-panel-bright rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-orange-300 mb-1">
              <Globe className="w-4 h-4 text-orange-400" />
              <span>UNIVERSAL ANIME MATRIX • ALL GENRES • UNDERRATED INCLUDED</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Universal Anime Gallery
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Browse our deep IMDb-verified vault or enable <span className="text-orange-300">Global Archive Live</span> to list &amp; search every anime in the world.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setLivePage(1);
              setWorldMode((v) => !v);
            }}
            className={`px-4 py-2.5 rounded-2xl text-xs font-mono-tech font-bold border transition flex items-center gap-2 ${
              worldMode
                ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 border-orange-300 shadow-lg shadow-orange-500/25'
                : 'bg-slate-900/80 text-orange-200 border-orange-400/35 hover:border-orange-400'
            }`}
          >
            <Globe className="w-4 h-4" />
            {worldMode ? 'GLOBAL ARCHIVE: ON (19,000+ TITLES)' : 'SWITCH TO GLOBAL ARCHIVE (ALL ANIME)'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-orange-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setLivePage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search any anime in the world, studio, or vibe..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-400"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={platform}
              onChange={(e) => {
                setLivePage(1);
                setPlatform(e.target.value as PlatformName | 'All');
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-slate-100"
              aria-label="Filter by streaming platform"
            >
              {PLATFORM_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p === 'All' ? 'All Platforms' : p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setLivePage(1);
                setStatusFilter(e.target.value as AnimeStatus | 'ALL');
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-slate-100"
              aria-label="Filter by release status"
            >
              <option value="ALL">All Status</option>
              <option value="FINISHED">Completed</option>
              <option value="RELEASING">Ongoing Airing</option>
              <option value="NOT_YET_RELEASED">Upcoming</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => {
                setLivePage(1);
                setSortBy(e.target.value as typeof sortBy);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-slate-100"
              aria-label="Sort anime"
            >
              <option value="rating">Sort: Highest IMDb / Score</option>
              <option value="viewers">Sort: Most Viewers Watched</option>
              <option value="boom">Sort: Highest Boom Peak</option>
              <option value="underrated">Sort: Most Underrated Gems</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono-tech text-slate-300">
              <Filter className="w-3.5 h-3.5 text-orange-400" />
              <span>GENRE MATRIX:</span>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-amber-300 hover:underline ml-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-mono-tech text-slate-200 cursor-pointer">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>Min Rating: {minRating.toFixed(1)}+</span>
                <input
                  type="range"
                  min={5.5}
                  max={9.0}
                  step={0.1}
                  value={minRating}
                  onChange={(e) => {
                    setLivePage(1);
                    setMinRating(Number(e.target.value));
                  }}
                  className="accent-orange-400 w-24"
                />
              </label>

              <button
                type="button"
                onClick={() => setFavoritesOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono-tech font-semibold border transition ${
                  favoritesOnly
                    ? 'bg-rose-500/25 text-rose-200 border-rose-400/60'
                    : 'bg-slate-900/70 text-slate-300 border-white/15 hover:border-rose-400/40'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                Favorites ({favoriteIds.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  setLivePage(1);
                  setUnderratedOnly((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono-tech font-semibold border transition ${
                  underratedOnly
                    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60'
                    : 'bg-slate-900/70 text-slate-300 border-white/15 hover:border-emerald-400/40'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Underrated Gems Only
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GENRE_OPTIONS.map((genre) => {
              const active = selectedGenres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                    active
                      ? 'bg-orange-400 text-slate-950 border-orange-300 font-bold shadow-md shadow-orange-500/20'
                      : 'bg-slate-900/75 text-slate-300 border-white/10 hover:border-orange-400/45 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tech text-slate-400 px-1">
        <span>
          Displaying <strong className="text-white">{displayedItems.length}</strong>{' '}
          {showingLive && liveTotal > 0 ? `of ~${liveTotal.toLocaleString()} worldwide ` : ''}anime
          entries
        </span>
        {loadingLive && (
          <span className="inline-flex items-center gap-1.5 text-orange-300">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Querying worldwide AniList archive...
          </span>
        )}
        {liveError && <span className="text-amber-300">{liveError}</span>}
      </div>

      {displayedItems.length === 0 && !loadingLive ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <p className="text-base font-heading text-slate-200">
            No matches for that filter combination.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/20 text-slate-200 hover:bg-white/10 transition"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => setWorldMode(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-orange-500 text-slate-950 hover:brightness-110 transition"
            >
              Search Worldwide Archive Live
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {displayedItems.map((anime) => (
            <HoloCard3D
              key={anime.id}
              anime={anime}
              isFavorite={favoriteIds.includes(anime.id)}
              isCompared={compareIds.includes(anime.id)}
              onInspect={onInspect}
              onQuickSchedule={onQuickSchedule}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}

      {showingLive && hasNextPage && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingLive}
            onClick={() => setLivePage((p) => p + 1)}
            className="px-6 py-3 rounded-2xl text-xs font-mono-tech font-bold bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 hover:brightness-110 disabled:opacity-50 transition shadow-lg shadow-orange-500/20"
          >
            {loadingLive ? 'Loading More Titles...' : 'Load Next 20 Anime From Worldwide Archive →'}
          </button>
        </div>
      )}
    </section>
  );
}
