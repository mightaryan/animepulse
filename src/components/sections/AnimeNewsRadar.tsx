import { BookOpen, Clock, Flame, Newspaper, Radio, RefreshCw, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import type { AnimeRecord, NewsItem } from '../../types/anime';

interface AnimeNewsRadarProps {
  newsItems: NewsItem[];
  ongoing: AnimeRecord[];
  upcoming: AnimeRecord[];
  autopilotSyncing: boolean;
  lastSyncLabel: string;
  liveSourcesCount: number;
  onRefreshAutopilot: () => void;
  onOpenNewsPost: (post: NewsItem) => void;
  onInspect: (anime: AnimeRecord) => void;
  onInspectById: (animeId: number) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
}

function formatCountdown(sec?: number): string {
  if (!sec || sec <= 0) return 'Airing Soon';
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  return `${days}d ${hours}h`;
}

export function AnimeNewsRadar({
  newsItems,
  ongoing,
  upcoming,
  autopilotSyncing,
  lastSyncLabel,
  liveSourcesCount,
  onRefreshAutopilot,
  onOpenNewsPost,
  onInspect,
  onInspectById,
  onQuickSchedule,
}: AnimeNewsRadarProps) {
  const [newsFilter, setNewsFilter] = useState<'ALL' | 'Ongoing' | 'Upcoming' | 'Industry'>('ALL');

  const visibleNews =
    newsFilter === 'ALL' ? newsItems : newsItems.filter((n) => n.category === newsFilter);

  return (
    <section className="space-y-8 animate-pulse-enter">
      {/* Illustrated Autopilot News Grid */}
      <div className="glass-panel-bright rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-orange-300 mb-1">
              <Newspaper className="w-4 h-4 text-orange-400" />
              <span>
                LIVE NEWS HUB • {liveSourcesCount} LIVE FEEDS • SYNCED {lastSyncLabel}
              </span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Illustrated Anime News &amp; Live Seasonal Radar
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Fresh headlines updated every 10 minutes with key visuals from Anime News Network, MyAnimeList, Anime Corner &amp; live AniList premieres.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshAutopilot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono-tech font-bold bg-orange-500/20 text-orange-200 border border-orange-400/40 hover:bg-orange-500/30 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${autopilotSyncing ? 'animate-spin' : ''}`} />
              {autopilotSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'Ongoing', 'Upcoming', 'Industry'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewsFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono-tech border transition ${
                    newsFilter === cat
                      ? 'bg-orange-500 text-slate-950 border-orange-300 font-bold'
                      : 'bg-slate-900/75 text-slate-300 border-white/15 hover:border-orange-400/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleNews.map((item) => (
            <article
              key={item.id}
              onClick={() => onOpenNewsPost(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenNewsPost(item);
                }
              }}
              className="group rounded-2xl overflow-hidden bg-slate-950/80 border border-orange-500/20 hover:border-orange-400/55 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="eager"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587-ivXNJ23SM1xB.jpg';
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-black/25 to-transparent" />
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px] font-mono-tech">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-slate-950 font-bold">
                      {item.seasonTag}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-black/75 text-amber-300 border border-amber-400/35 backdrop-blur-sm font-bold">
                      {item.highlightBadge}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <div className="text-[11px] font-mono-tech text-orange-300/90">
                    {item.sourceLabel} • {item.dateLabel}
                  </div>
                  <h3 className="font-heading font-bold text-sm sm:text-base text-white leading-snug group-hover:text-orange-300 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>
              </div>

              <div
                className="px-4 pb-3.5 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono-tech"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2">
                  {item.relatedAnimeId && (
                    <button
                      type="button"
                      onClick={() => onInspectById(item.relatedAnimeId!)}
                      className="px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-200 border border-orange-400/35 hover:bg-orange-500/25 transition"
                    >
                      Inspect Anime
                    </button>
                  )}
                  <span className="text-slate-400">{item.platforms[0]}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNewsPost(item)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 text-amber-200 border border-amber-400/35 hover:bg-amber-400/25 transition font-semibold"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Read Post</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Live Ongoing Simulcasts */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-orange-400 animate-pulse" />
          <div>
            <h3 className="font-display font-bold text-xl text-white">
              Ongoing Simulcasts &amp; Next Episode Countdowns
            </h3>
            <p className="text-xs text-slate-400">
              Live trending releases updated every 10 minutes worldwide.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {ongoing.map((anime) => (
            <div
              key={anime.id}
              onClick={() => onInspect(anime)}
              className="glass-panel rounded-2xl overflow-hidden cursor-pointer hover:border-orange-400/60 transition flex flex-col"
            >
              <div className="relative h-48 bg-slate-900">
                <img
                  src={anime.coverImage}
                  alt={anime.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-transparent to-transparent" />
                {anime.nextAiringEpisode && (
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-orange-950/90 border border-orange-400/50 text-[10px] font-mono-tech font-bold text-orange-200 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-orange-400" />
                    Ep {anime.nextAiringEpisode.episode} in{' '}
                    {formatCountdown(anime.nextAiringEpisode.timeUntilAiring)}
                  </div>
                )}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono-tech">
                  <span className="text-amber-300 inline-flex items-center gap-1 font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {anime.communityScore.toFixed(1)}
                  </span>
                  <span className="text-orange-300 inline-flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-400" />
                    {anime.boomPeakScore}
                  </span>
                </div>
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                <h4 className="font-heading font-bold text-xs sm:text-sm text-white line-clamp-2">
                  {anime.title}
                </h4>
                <div
                  className="flex items-center justify-between text-[10px] font-mono-tech"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-slate-400">{anime.genres.slice(0, 2).join(' • ')}</span>
                  <button
                    type="button"
                    onClick={() => onQuickSchedule(anime)}
                    className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-200 border border-orange-400/35"
                  >
                    + PLAN
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming Premieres */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-display font-bold text-xl text-white">
              Most Anticipated Upcoming Anime
            </h3>
            <p className="text-xs text-slate-400">
              High-hype upcoming premieres ranked by global watchlist demand.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {upcoming.map((anime) => (
            <div
              key={anime.id}
              onClick={() => onInspect(anime)}
              className="glass-panel rounded-2xl overflow-hidden cursor-pointer hover:border-amber-400/60 transition flex flex-col"
            >
              <div className="relative h-44 bg-slate-900">
                <img
                  src={anime.coverImage}
                  alt={anime.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-transparent to-transparent" />
                <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/80 border border-amber-400/45 text-[10px] font-mono-tech font-bold text-amber-200">
                  {anime.season && anime.seasonYear ? `${anime.season} ${anime.seasonYear}` : 'UPCOMING'}
                </div>
              </div>
              <div className="p-3 space-y-1.5">
                <h4 className="font-heading font-bold text-xs sm:text-sm text-white line-clamp-2">
                  {anime.title}
                </h4>
                <p className="text-[10px] font-mono-tech text-orange-300">
                  {(anime.planningToWatch || anime.totalViewers).toLocaleString()} waiting
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
