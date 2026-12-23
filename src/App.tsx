import { CheckCircle2 } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { CommandPaletteModal } from './components/modals/CommandPaletteModal';
import { HeroHub } from './components/sections/HeroHub';
import { NetflixCarousels } from './components/sections/NetflixCarousels';
import type { RenderQuality, SceneMode } from './components/three/ParadoxScene';
import { CURATED_ANIME_CATALOG, findAnimeInCatalog } from './data/catalog';
import { ANIME_NEWS_FEED } from './data/curatedEnrichments';
import {
  loadAutopilotCache,
  runAutopilotSync,
  type AutopilotSnapshot,
} from './services/autopilot';
import { createScheduleEntry, loadSchedule, saveSchedule, WEEK_DAYS } from './services/scheduler';
import { loadFavorites, saveFavorites } from './services/watchlist';
import type { AnimeRecord, NewsItem, ScheduleEntry, WeekDay } from './types/anime';

const ParadoxScene = lazy(() =>
  import('./components/three/ParadoxScene').then((m) => ({ default: m.ParadoxScene }))
);
const UniversalVault = lazy(() =>
  import('./components/sections/UniversalVault').then((m) => ({ default: m.UniversalVault }))
);
const ParadoxOracle = lazy(() =>
  import('./components/sections/ParadoxOracle').then((m) => ({ default: m.ParadoxOracle }))
);
const GenreScheduler = lazy(() =>
  import('./components/sections/GenreScheduler').then((m) => ({ default: m.GenreScheduler }))
);
const AnimeNewsRadar = lazy(() =>
  import('./components/sections/AnimeNewsRadar').then((m) => ({ default: m.AnimeNewsRadar }))
);
const CompareArena = lazy(() =>
  import('./components/sections/CompareArena').then((m) => ({ default: m.CompareArena }))
);
const AnimeDetailModal = lazy(() =>
  import('./components/modals/AnimeDetailModal').then((m) => ({ default: m.AnimeDetailModal }))
);
const NewsReaderModal = lazy(() =>
  import('./components/modals/NewsReaderModal').then((m) => ({ default: m.NewsReaderModal }))
);

function getInitialTab(): SceneMode {
  if (typeof window === 'undefined') return 'discover';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (
    param === 'vault' ||
    param === 'oracle' ||
    param === 'scheduler' ||
    param === 'news' ||
    param === 'compare'
  ) {
    return param;
  }
  return 'discover';
}

function getInitialSelectedAnime(): AnimeRecord | null {
  if (typeof window === 'undefined') return null;
  const idParam = Number(new URLSearchParams(window.location.search).get('anime'));
  if (!idParam) return null;
  return findAnimeInCatalog(idParam) ?? null;
}

function formatSyncAge(ts: number): string {
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (mins < 1) return 'JUST NOW';
  if (mins < 60) return `${mins}M AGO`;
  return `${Math.floor(mins / 60)}H AGO`;
}

export function App() {
  const [activeTab, setActiveTab] = useState<SceneMode>(getInitialTab);
  const [quality, setQuality] = useState<RenderQuality>('ultra');
  const [selectedAnime, setSelectedAnime] = useState<AnimeRecord | null>(getInitialSelectedAnime);
  const [selectedPost, setSelectedPost] = useState<NewsItem | null>(null);
  const [discoveredPool, setDiscoveredPool] = useState<AnimeRecord[]>([]);
  const [vaultPreset, setVaultPreset] = useState<{
    underrated?: boolean;
    favorites?: boolean;
    genre?: string;
    platform?: string;
    query?: string;
  } | null>(null);

  const [schedule, setSchedule] = useState<ScheduleEntry[]>(() => loadSchedule());
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => loadFavorites());
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const initialCache = loadAutopilotCache();
  const [autopilot, setAutopilot] = useState<AutopilotSnapshot>(() => ({
    news: initialCache?.news ?? ANIME_NEWS_FEED,
    ongoing:
      initialCache?.ongoing ??
      CURATED_ANIME_CATALOG.filter((a) => a.status === 'RELEASING').slice(0, 8),
    upcoming: initialCache?.upcoming ?? [],
    trendingNow: initialCache?.trendingNow ?? CURATED_ANIME_CATALOG.slice(0, 10),
    syncedAt: initialCache?.syncedAt ?? Date.now(),
    liveSourcesCount: initialCache?.liveSourcesCount ?? 1,
  }));
  const [autopilotSyncing, setAutopilotSyncing] = useState(false);
  const [, setClockTick] = useState(0);

  const triggerAutopilot = useCallback(async (force = false) => {
    setAutopilotSyncing(true);
    try {
      const snap = await runAutopilotSync(force);
      setAutopilot(snap);
      if (force) setToast(`Synced ${snap.news.length} illustrated dispatches`);
    } finally {
      setAutopilotSyncing(false);
    }
  }, []);

  // Background refresh on mount, every 10 minutes, and on tab refocus after >= 10 minutes
  useEffect(() => {
    const TEN_MIN_MS = 10 * 60 * 1000;
    const bootTimer = window.setTimeout(() => {
      void triggerAutopilot(false);
    }, 120);
    const interval = window.setInterval(() => {
      void triggerAutopilot(true);
    }, TEN_MIN_MS);
    const tickTimer = window.setInterval(() => {
      setClockTick((t) => t + 1);
    }, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - autopilot.syncedAt >= TEN_MIN_MS) {
        void triggerAutopilot(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(bootTimer);
      window.clearInterval(interval);
      window.clearInterval(tickTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [triggerAutopilot, autopilot.syncedAt]);

  // Persistence
  useEffect(() => {
    saveSchedule(schedule);
  }, [schedule]);

  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  // Keyboard Shortcut Ctrl+K / '/' for Quick Command Search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (!typing && e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Dynamic SEO Title & Meta Description per view / selected anime
  useEffect(() => {
    const titles: Record<SceneMode, string> = {
      discover: 'AnimePulse — 3D Anime Discovery, IMDb Ratings, Live News & Genre Scheduler',
      vault: 'All Anime Archive & Underrated Gems — AnimePulse',
      oracle: 'What Anime Should I Watch? Free Recommender — AnimePulse',
      scheduler: 'Genre-Wise Weekly Anime Watch Scheduler — AnimePulse',
      compare: 'Side-by-Side Anime Telemetry Compare Arena — AnimePulse',
      news: 'Live Illustrated Anime News & Airing Radar — AnimePulse',
    };
    document.title = selectedAnime
      ? `${selectedAnime.title} (★ ${(selectedAnime.imdbRating ?? selectedAnime.communityScore).toFixed(1)}) — AnimePulse`
      : titles[activeTab];
  }, [activeTab, selectedAnime]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const combinedCatalog = useMemo(() => {
    const map = new Map<number, AnimeRecord>();
    CURATED_ANIME_CATALOG.forEach((a) => map.set(a.id, a));
    autopilot.ongoing.forEach((a) => {
      if (!map.has(a.id)) map.set(a.id, a);
    });
    autopilot.upcoming.forEach((a) => {
      if (!map.has(a.id)) map.set(a.id, a);
    });
    discoveredPool.forEach((a) => {
      if (!map.has(a.id)) map.set(a.id, a);
    });
    return Array.from(map.values());
  }, [autopilot.ongoing, autopilot.upcoming, discoveredPool]);

  const handleInspect = (anime: AnimeRecord) => {
    setDiscoveredPool((prev) => (prev.some((p) => p.id === anime.id) ? prev : [...prev, anime]));
    setSelectedAnime(anime);
  };

  const handleInspectById = (animeId: number) => {
    const found = findAnimeInCatalog(animeId, combinedCatalog);
    if (found) setSelectedAnime(found);
  };

  const handleToggleFavorite = (anime: AnimeRecord) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(anime.id);
      const next = exists ? prev.filter((id) => id !== anime.id) : [...prev, anime.id];
      setToast(exists ? `Removed "${anime.title}" from Favorites` : `Saved "${anime.title}" to Favorites`);
      return next;
    });
  };

  const handleToggleCompare = (anime: AnimeRecord) => {
    setDiscoveredPool((prev) => (prev.some((p) => p.id === anime.id) ? prev : [...prev, anime]));
    setCompareIds((prev) => {
      if (prev.includes(anime.id)) return prev.filter((id) => id !== anime.id);
      const next = [...prev, anime.id].slice(-2);
      setToast(
        next.length === 2
          ? `Pinned "${anime.title}" — Open Compare Arena to view showdown!`
          : `Pinned "${anime.title}" for comparison (pick 1 more)`
      );
      return next;
    });
  };

  const handleQuickSchedule = (anime: AnimeRecord) => {
    const counts = new Map<WeekDay, number>(WEEK_DAYS.map((d) => [d, 0]));
    schedule.forEach((s) => counts.set(s.day, (counts.get(s.day) ?? 0) + 1));
    const bestDay = [...WEEK_DAYS].sort((a, b) => (counts.get(a) ?? 0) - (counts.get(b) ?? 0))[0];
    if (schedule.some((s) => s.animeId === anime.id && s.day === bestDay)) {
      setToast(`"${anime.title}" is already scheduled on ${bestDay}`);
      return;
    }
    const entry = createScheduleEntry(anime, bestDay);
    setSchedule((prev) => [...prev, entry]);
    setToast(`Scheduled "${anime.title}" on ${bestDay} (${anime.genres[0] ?? 'Anime'})`);
  };

  const handleScheduleBatch = (items: AnimeRecord[]) => {
    const newEntries: ScheduleEntry[] = [];
    items.forEach((anime, idx) => {
      const day = WEEK_DAYS[idx % WEEK_DAYS.length];
      if (!schedule.some((s) => s.animeId === anime.id)) {
        newEntries.push(createScheduleEntry(anime, day));
      }
    });
    if (newEntries.length > 0) {
      setSchedule((prev) => [...prev, ...newEntries]);
      setToast(`Added ${newEntries.length} recommended anime to your weekly schedule!`);
    } else {
      setToast('Those top picks are already in your schedule!');
    }
  };

  const handleAddToSchedule = (
    anime: AnimeRecord,
    day: WeekDay,
    slotLabel: string,
    epsPerSession: number
  ) => {
    const entry = createScheduleEntry(anime, day, slotLabel, epsPerSession);
    setSchedule((prev) => [...prev, entry]);
    setToast(`Added "${anime.title}" to ${day} • ${slotLabel}`);
  };

  const handleUpdateScheduleEntry = (id: string, patch: Partial<ScheduleEntry>) => {
    setSchedule((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleRemoveScheduleEntry = (id: string) => {
    setSchedule((prev) => prev.filter((item) => item.id !== id));
  };

  const handleNavigateVault = (preset?: {
    underrated?: boolean;
    favorites?: boolean;
    genre?: string;
    platform?: string;
    query?: string;
  }) => {
    setVaultPreset(preset ?? null);
    setActiveTab('vault');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeTab = (tab: SceneMode) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredHeroItems = useMemo(() => {
    const picks = [
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Attack on Titan')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Frieren')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Steins;Gate')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Link Click')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Vinland Saga')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('ODDTAXI') || a.title.includes('Odd Taxi')),
      CURATED_ANIME_CATALOG.find((a) => a.title.includes('Edgerunners')),
    ].filter((x): x is AnimeRecord => Boolean(x));
    return picks.length >= 4 ? picks : CURATED_ANIME_CATALOG.slice(0, 7);
  }, []);

  const underratedCount = useMemo(
    () => CURATED_ANIME_CATALOG.filter((a) => a.isUnderratedGem).length,
    []
  );

  const lastSyncLabel = formatSyncAge(autopilot.syncedAt);

  return (
    <div className="min-h-screen flex flex-col text-slate-100 relative">
      <Suspense fallback={null}>
        <ParadoxScene mode={activeTab} quality={quality} />
      </Suspense>

      <Navbar
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        scheduleCount={schedule.length}
        compareCount={compareIds.length}
        favoriteCount={favoriteIds.length}
        quality={quality}
        onChangeQuality={setQuality}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenFavorites={() => handleNavigateVault({ favorites: true })}
        autopilotSyncing={autopilotSyncing}
        lastSyncLabel={lastSyncLabel}
        onManualSync={() => void triggerAutopilot(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-10">
        {activeTab === 'discover' && (
          <>
            <HeroHub
              featuredItems={featuredHeroItems}
              latestNews={autopilot.news}
              liveOngoing={autopilot.ongoing}
              curatedCount={CURATED_ANIME_CATALOG.length}
              underratedCount={underratedCount}
              autopilotSyncing={autopilotSyncing}
              lastSyncLabel={lastSyncLabel}
              onSelectAnime={handleInspect}
              onSelectAnimeById={handleInspectById}
              onOpenNewsPost={setSelectedPost}
              onQuickSchedule={handleQuickSchedule}
              onNavigate={handleChangeTab}
              onHomeSearch={(q) => handleNavigateVault({ query: q })}
            />
            <NetflixCarousels
              catalog={CURATED_ANIME_CATALOG}
              liveOngoing={autopilot.ongoing}
              favoriteIds={favoriteIds}
              compareIds={compareIds}
              onInspect={handleInspect}
              onQuickSchedule={handleQuickSchedule}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
              onNavigateVault={handleNavigateVault}
            />
          </>
        )}

        <Suspense
          fallback={
            <div className="glass-panel rounded-3xl p-12 text-center text-xs font-mono-tech text-orange-300 animate-pulse">
              Loading AnimePulse Module...
            </div>
          }
        >
          {activeTab === 'vault' && (
            <UniversalVault
              key={JSON.stringify(vaultPreset)}
              curatedCatalog={CURATED_ANIME_CATALOG}
              favoriteIds={favoriteIds}
              compareIds={compareIds}
              initialFilter={vaultPreset}
              onInspect={handleInspect}
              onQuickSchedule={handleQuickSchedule}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
            />
          )}

          {activeTab === 'oracle' && (
            <ParadoxOracle
              catalog={combinedCatalog}
              onInspect={handleInspect}
              onQuickSchedule={handleQuickSchedule}
              onScheduleBatch={handleScheduleBatch}
            />
          )}

          {activeTab === 'scheduler' && (
            <GenreScheduler
              catalog={combinedCatalog}
              schedule={schedule}
              onReplaceSchedule={(next) => {
                setSchedule(next);
                setToast(next.length > 0 ? 'Generated 7-Day Genre Schedule!' : 'Schedule cleared');
              }}
              onAddManualEntry={handleAddToSchedule}
              onUpdateEntry={handleUpdateScheduleEntry}
              onRemoveEntry={handleRemoveScheduleEntry}
              onInspectById={handleInspectById}
            />
          )}

          {activeTab === 'compare' && (
            <CompareArena
              catalog={combinedCatalog}
              pinnedIds={compareIds}
              onInspect={handleInspect}
            />
          )}

          {activeTab === 'news' && (
            <AnimeNewsRadar
              newsItems={autopilot.news}
              ongoing={autopilot.ongoing}
              upcoming={autopilot.upcoming}
              autopilotSyncing={autopilotSyncing}
              lastSyncLabel={lastSyncLabel}
              liveSourcesCount={autopilot.liveSourcesCount}
              onRefreshAutopilot={() => void triggerAutopilot(true)}
              onOpenNewsPost={setSelectedPost}
              onInspect={handleInspect}
              onInspectById={handleInspectById}
              onQuickSchedule={handleQuickSchedule}
            />
          )}
        </Suspense>
      </main>

      <Footer
        lastSyncLabel={lastSyncLabel}
        curatedCount={CURATED_ANIME_CATALOG.length}
        onNavigateTab={handleChangeTab}
        onNavigateVaultPreset={handleNavigateVault}
      />

      <Suspense fallback={null}>
        <AnimeDetailModal
          anime={selectedAnime}
          catalog={combinedCatalog}
          isFavorite={selectedAnime ? favoriteIds.includes(selectedAnime.id) : false}
          isCompared={selectedAnime ? compareIds.includes(selectedAnime.id) : false}
          onClose={() => setSelectedAnime(null)}
          onSelectAnime={handleInspect}
          onToggleFavorite={handleToggleFavorite}
          onToggleCompare={handleToggleCompare}
          onAddToSchedule={handleAddToSchedule}
        />
        <NewsReaderModal
          post={selectedPost}
          allPosts={autopilot.news}
          catalog={combinedCatalog}
          onClose={() => setSelectedPost(null)}
          onSelectPost={setSelectedPost}
          onInspectAnime={handleInspect}
          onQuickSchedule={handleQuickSchedule}
        />
      </Suspense>

      <CommandPaletteModal
        open={paletteOpen}
        catalog={combinedCatalog}
        onClose={() => setPaletteOpen(false)}
        onSelectAnime={handleInspect}
        onNavigateTab={handleChangeTab}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl glass-panel-bright border border-orange-400/55 text-xs font-mono-tech text-orange-200 flex items-center gap-2 shadow-2xl animate-modal-pop">
          <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
