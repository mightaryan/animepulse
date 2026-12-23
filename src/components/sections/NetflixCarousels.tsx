import { ChevronLeft, ChevronRight, Flame, Sparkles, Star, Tv } from 'lucide-react';
import { useRef } from 'react';
import type { AnimeRecord } from '../../types/anime';
import { HoloCard3D } from '../ui/HoloCard3D';

interface ShelfRowProps {
  title: string;
  subtitle: string;
  badge?: string;
  accentClass?: string;
  items: AnimeRecord[];
  favoriteIds: number[];
  compareIds: number[];
  onInspect: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  onToggleFavorite: (anime: AnimeRecord) => void;
  onToggleCompare: (anime: AnimeRecord) => void;
  onViewAll?: () => void;
  perfLazy?: boolean;
}

function ShelfRow({
  title,
  subtitle,
  badge,
  accentClass = 'text-orange-400',
  items,
  favoriteIds,
  compareIds,
  onInspect,
  onQuickSchedule,
  onToggleFavorite,
  onToggleCompare,
  onViewAll,
  perfLazy = false,
}: ShelfRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollBy = (dx: number) => {
    scrollerRef.current?.scrollBy({ left: dx, behavior: 'smooth' });
  };

  return (
    <section className={`space-y-3.5 ${perfLazy ? 'perf-section' : ''}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {badge && (
            <span className={`text-[11px] font-mono-tech uppercase tracking-widest ${accentClass}`}>
              {badge}
            </span>
          )}
          <h2 className="font-display font-bold text-lg sm:text-2xl text-white tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="px-3 py-1.5 rounded-xl text-xs font-mono-tech text-orange-300 border border-orange-400/30 bg-orange-500/8 hover:bg-orange-500/20 transition"
            >
              Explore All →
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollBy(-520)}
            aria-label={`Scroll ${title} left`}
            className="p-2 rounded-xl glass-panel text-slate-300 hover:text-white hover:border-orange-400/45 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(520)}
            aria-label={`Scroll ${title} right`}
            className="p-2 rounded-xl glass-panel text-slate-300 hover:text-white hover:border-orange-400/45 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-4 overflow-x-auto no-scrollbar pb-3 pt-1 px-0.5 scroll-smooth"
      >
        {items.map((anime) => (
          <HoloCard3D
            key={anime.id}
            anime={anime}
            isFavorite={favoriteIds.includes(anime.id)}
            isCompared={compareIds.includes(anime.id)}
            onInspect={onInspect}
            onQuickSchedule={onQuickSchedule}
            onToggleFavorite={onToggleFavorite}
            onToggleCompare={onToggleCompare}
            compact
          />
        ))}
      </div>
    </section>
  );
}

interface NetflixCarouselsProps {
  catalog: AnimeRecord[];
  liveOngoing: AnimeRecord[];
  favoriteIds: number[];
  compareIds: number[];
  onInspect: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  onToggleFavorite: (anime: AnimeRecord) => void;
  onToggleCompare: (anime: AnimeRecord) => void;
  onNavigateVault: (preset?: { underrated?: boolean; genre?: string; platform?: string }) => void;
}

export function NetflixCarousels({
  catalog,
  liveOngoing,
  favoriteIds,
  compareIds,
  onInspect,
  onQuickSchedule,
  onToggleFavorite,
  onToggleCompare,
  onNavigateVault,
}: NetflixCarouselsProps) {
  const topImdb = [...catalog]
    .sort((a, b) => (b.imdbRating ?? b.communityScore) - (a.imdbRating ?? a.communityScore))
    .slice(0, 12);

  const underratedGems = [...catalog]
    .filter((a) => a.isUnderratedGem)
    .sort((a, b) => (b.imdbRating ?? b.communityScore) - (a.imdbRating ?? a.communityScore))
    .slice(0, 12);

  const boomTitans = [...catalog]
    .sort((a, b) => b.boomPeakScore - a.boomPeakScore || b.totalViewers - a.totalViewers)
    .slice(0, 12);

  const mindBending = [...catalog]
    .filter((a) =>
      a.genres.some((g) => ['Psychological', 'Sci-Fi', 'Mystery', 'Thriller'].includes(g))
    )
    .sort((a, b) => (b.imdbRating ?? b.communityScore) - (a.imdbRating ?? a.communityScore))
    .slice(0, 12);

  const adrenalineAction = [...catalog]
    .filter((a) => a.genres.some((g) => ['Action', 'Sports', 'Fantasy'].includes(g)))
    .sort((a, b) => b.totalViewers - a.totalViewers)
    .slice(0, 12);

  const jioHotstarAndCrunchy = [...catalog]
    .filter((a) =>
      a.streamingSources.some((s) => s.platform === 'JioHotstar' || s.platform === 'Crunchyroll')
    )
    .slice(0, 12);

  return (
    <div className="space-y-11">
      {liveOngoing.length > 0 && (
        <ShelfRow
          badge="● LIVE SEASON NOW"
          accentClass="text-orange-400"
          title="Fresh On-Air Drops & Trending Simulcasts"
          subtitle="Refreshed every 10 minutes from live seasonal broadcasts worldwide."
          items={liveOngoing.slice(0, 12)}
          favoriteIds={favoriteIds}
          compareIds={compareIds}
          onInspect={onInspect}
          onQuickSchedule={onQuickSchedule}
          onToggleFavorite={onToggleFavorite}
          onToggleCompare={onToggleCompare}
          onViewAll={() => onNavigateVault()}
        />
      )}

      <ShelfRow
        badge="★ CONSENSUS APEX"
        accentClass="text-amber-400"
        title="Highest Rated on IMDb & Global Consensus"
        subtitle="Masterpieces with 8.3 to 9.1+ IMDb ratings, episode-wise rankings, and proven viewer retention."
        items={topImdb}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault()}
      />

      <ShelfRow
        badge="◆ HIDDEN VAULT"
        accentClass="text-emerald-400"
        title="Underrated Masterpieces You Shouldn't Miss"
        subtitle="High-IMDb sleepers (7.7–8.8) with extraordinary storytelling that flew under mainstream radar."
        items={underratedGems}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault({ underrated: true })}
        perfLazy
      />

      <ShelfRow
        badge="▲ PEAK VELOCITY"
        accentClass="text-rose-400"
        title="Boom Peak Phenomena & Most Watched Titans"
        subtitle="Ranked by historical surge intensity, internet-breaking moments, and total tracked viewership."
        items={boomTitans}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault()}
        perfLazy
      />

      <ShelfRow
        badge="◈ COGNITIVE LABYRINTH"
        accentClass="text-orange-300"
        title="Hypothetical Worlds, Mind-Games & Sci-Fi Paradoxes"
        subtitle="Time loops, psychological duels, and philosophical worlds engineered to warp perception."
        items={mindBending}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault({ genre: 'Psychological' })}
        perfLazy
      />

      <ShelfRow
        badge="⚡ KINETIC ADRENALINE"
        accentClass="text-amber-300"
        title="Sakuga Action, Dark Fantasy & High-Stakes Sports"
        subtitle="Unmatched choreography, tournament arcs, and peak emotional battle episodes."
        items={adrenalineAction}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault({ genre: 'Action' })}
        perfLazy
      />

      <ShelfRow
        badge="▶ STREAMING READY"
        accentClass="text-orange-400"
        title="Direct Stream Locator — Crunchyroll, JioHotstar, Netflix & Prime"
        subtitle="One-click official streaming discovery with zero sign-in walls."
        items={jioHotstarAndCrunchy}
        favoriteIds={favoriteIds}
        compareIds={compareIds}
        onInspect={onInspect}
        onQuickSchedule={onQuickSchedule}
        onToggleFavorite={onToggleFavorite}
        onToggleCompare={onToggleCompare}
        onViewAll={() => onNavigateVault({ platform: 'JioHotstar' })}
        perfLazy
      />

      {/* Legend Strip */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400" />
          <span>Verified IMDb &amp; Live AniList/TVmaze Telemetry</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Underrated Index compares critical quality vs mainstream exposure</span>
        </div>
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-400" />
          <span>Boom Peak tracks historical viewership surge velocity</span>
        </div>
        <div className="flex items-center gap-2">
          <Tv className="w-4 h-4 text-amber-300" />
          <span>Direct stream pills for Crunchyroll, Netflix, Prime Video &amp; JioHotstar</span>
        </div>
      </div>
    </div>
  );
}
