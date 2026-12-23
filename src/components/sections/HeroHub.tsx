import {
  ArrowRight,
  BookOpen,
  Brain,
  Calendar,
  Flame,
  Newspaper,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AnimeRecord, NewsItem } from '../../types/anime';
import { Hero3DCoverflow } from '../three/Hero3DCoverflow';
import type { SceneMode } from '../three/ParadoxScene';

interface HeroHubProps {
  featuredItems: AnimeRecord[];
  latestNews: NewsItem[];
  liveOngoing: AnimeRecord[];
  curatedCount: number;
  underratedCount: number;
  autopilotSyncing: boolean;
  lastSyncLabel: string;
  onSelectAnime: (anime: AnimeRecord) => void;
  onSelectAnimeById: (animeId: number) => void;
  onOpenNewsPost: (post: NewsItem) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  onNavigate: (tab: SceneMode) => void;
  onHomeSearch: (query: string) => void;
}

export function HeroHub({
  featuredItems,
  latestNews,
  liveOngoing,
  curatedCount,
  underratedCount,
  autopilotSyncing,
  lastSyncLabel,
  onSelectAnime,
  onSelectAnimeById,
  onOpenNewsPost,
  onQuickSchedule,
  onNavigate,
  onHomeSearch,
}: HeroHubProps) {
  const [homeQuery, setHomeQuery] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (homeQuery.trim().length > 0) {
      onHomeSearch(homeQuery.trim());
    } else {
      onNavigate('vault');
    }
  };

  const tickerItems = [
    ...latestNews.slice(0, 5).map((n) => `📰 ${n.title}`),
    ...liveOngoing.slice(0, 4).map((a) => `🔥 ON AIR: ${a.title} (★ ${a.communityScore.toFixed(1)})`),
  ];

  const heroNews = latestNews.slice(0, 4);

  return (
    <div className="space-y-8 animate-pulse-enter">
      {/* Live News & Airing Marquee Ticker */}
      <div className="rounded-2xl glass-panel border border-orange-500/25 px-3 py-2 flex items-center gap-3 overflow-hidden">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono-tech font-bold bg-orange-500/20 text-orange-300 border border-orange-400/40 shrink-0">
          <Radio className={`w-3 h-3 text-orange-400 ${autopilotSyncing ? 'animate-spin' : 'animate-pulse'}`} />
          LIVE PULSE • {lastSyncLabel}
        </span>
        <div className="flex-1 overflow-hidden">
          <div className="animate-ticker gap-8 text-xs font-mono-tech text-slate-300 whitespace-nowrap">
            {[...tickerItems, ...tickerItems].map((text, idx) => (
              <span key={idx} className="inline-flex items-center gap-2 hover:text-orange-300 transition">
                <span>{text}</span>
                <span className="text-orange-500/50">•</span>
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('news')}
          className="text-[11px] font-mono-tech text-orange-300 hover:text-orange-200 shrink-0"
        >
          Live Feed →
        </button>
      </div>

      {/* Hero Split Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/12 border border-orange-400/35 text-[11px] font-mono-tech text-orange-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>FREE FOR ALL • ZERO SIGN-IN • ANIME ONLY</span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-5xl leading-[1.08] tracking-tight text-white">
            Welcome to{' '}
            <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-rose-400 bg-clip-text text-transparent">
              AnimePulse
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Your real-time 3D anime command hub — IMDb scores, episode-wise rankings, viewership boom peaks, hidden underrated gems, live illustrated news, genre watch scheduling, and direct clicks to Crunchyroll, Netflix, Prime Video &amp; JioHotstar.
          </p>

          {/* Fast Inline Home Search */}
          <form onSubmit={handleSubmit} className="relative">
            <Search className="w-4 h-4 text-orange-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={homeQuery}
              onChange={(e) => setHomeQuery(e.target.value)}
              placeholder="Search any anime in the world (e.g. Frieren, Odd Taxi, Solo Leveling)..."
              className="w-full pl-10 pr-28 py-3 rounded-2xl bg-slate-950/85 border border-orange-500/30 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-400 shadow-lg shadow-orange-500/5"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 hover:brightness-110 transition"
            >
              Find Now
            </button>
          </form>

          {/* Primary Decision CTAs */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('oracle')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 text-slate-950 hover:brightness-110 transition shadow-xl shadow-orange-500/25 animate-ember-glow"
            >
              <Brain className="w-4 h-4" />
              What Should I Watch?
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('scheduler')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold glass-panel-bright text-orange-200 hover:text-white transition"
            >
              <Calendar className="w-4 h-4 text-orange-400" />
              Genre Scheduler
            </button>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-2xl p-3 glass-panel">
              <div className="font-display font-bold text-lg sm:text-xl text-orange-300">
                {curatedCount}+
              </div>
              <div className="text-[10px] font-mono-tech text-slate-400 uppercase">
                IMDb Deep Vault
              </div>
            </div>
            <div className="rounded-2xl p-3 glass-panel">
              <div className="font-display font-bold text-lg sm:text-xl text-emerald-300 inline-flex items-center gap-1">
                {underratedCount}
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="text-[10px] font-mono-tech text-slate-400 uppercase">
                Underrated Gems
              </div>
            </div>
            <div className="rounded-2xl p-3 glass-panel">
              <div className="font-display font-bold text-lg sm:text-xl text-amber-300">
                19,000+
              </div>
              <div className="text-[10px] font-mono-tech text-slate-400 uppercase">
                World Archive
              </div>
            </div>
          </div>
        </div>

        {/* Right 3D Spatial Coverflow Showcase */}
        <div className="lg:col-span-7">
          <Hero3DCoverflow
            items={featuredItems}
            onSelectAnime={onSelectAnime}
            onQuickSchedule={onQuickSchedule}
          />
        </div>
      </section>

      {/* Home Page Illustrated Latest Anime News Pulse */}
      {heroNews.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech text-orange-400 uppercase tracking-widest">
                <Newspaper className="w-3.5 h-3.5" />
                <span>LIVE NEWS PULSE • WITH KEY VISUALS</span>
              </div>
              <h2 className="font-display font-bold text-lg sm:text-2xl text-white">
                Latest Anime News &amp; Ongoing Premieres
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="px-3.5 py-1.5 rounded-xl text-xs font-mono-tech text-orange-300 border border-orange-400/30 bg-orange-500/10 hover:bg-orange-500/20 transition"
            >
              All News &amp; Airing Radar →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {heroNews.map((item) => (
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
                className="group glass-panel rounded-2xl overflow-hidden border border-orange-500/20 hover:border-orange-400/60 transition-all duration-300 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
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
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 text-[10px] font-mono-tech">
                      <span className="px-2 py-0.5 rounded-full bg-orange-500 text-slate-950 font-bold">
                        {item.category.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-black/75 text-amber-300 border border-amber-400/35 backdrop-blur-sm">
                        {item.highlightBadge}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div className="text-[10px] font-mono-tech text-orange-300/90">
                      {item.sourceLabel} • {item.dateLabel}
                    </div>
                    <h3 className="font-heading font-bold text-sm text-white line-clamp-2 leading-snug group-hover:text-orange-300 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{item.summary}</p>
                  </div>
                </div>

                <div
                  className="px-3.5 pb-3.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono-tech"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.relatedAnimeId ? (
                    <button
                      type="button"
                      onClick={() => onSelectAnimeById(item.relatedAnimeId!)}
                      className="text-orange-300 hover:underline inline-flex items-center gap-1"
                    >
                      <Flame className="w-3 h-3" />
                      View Telemetry
                    </button>
                  ) : (
                    <span className="text-slate-500">{item.platforms[0]}</span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenNewsPost(item)}
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Read Post</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
