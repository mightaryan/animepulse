import {
  Activity,
  ArrowUp,
  ExternalLink,
  Radio,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SceneMode } from '../three/ParadoxScene';

interface FooterProps {
  lastSyncLabel: string;
  curatedCount: number;
  onNavigateTab: (tab: SceneMode) => void;
  onNavigateVaultPreset: (preset: { underrated?: boolean; genre?: string; platform?: string }) => void;
}

const FOOTER_GENRES = [
  'Action',
  'Psychological',
  'Sci-Fi',
  'Mystery',
  'Fantasy',
  'Sports',
  'Drama',
  'Slice of Life',
];

const STREAMING_PARTNERS = [
  { name: 'Crunchyroll', url: 'https://www.crunchyroll.com/' },
  { name: 'Netflix Anime', url: 'https://www.netflix.com/browse/genre/7424' },
  { name: 'Prime Video', url: 'https://www.primevideo.com/' },
  { name: 'JioHotstar Animeverse', url: 'https://www.hotstar.com/' },
  { name: 'HIDIVE', url: 'https://www.hidive.com/' },
];

export function Footer({
  lastSyncLabel,
  curatedCount,
  onNavigateTab,
  onNavigateVaultPreset,
}: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative mt-16 border-t border-orange-500/25 bg-[#07050a]/92 backdrop-blur-xl">
      {/* Subtle Top Molten Gradient Line */}
      <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-orange-500/70 to-transparent" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Column 1: Brand & Status */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 via-amber-400 to-rose-500 p-[1.5px]">
                <div className="w-full h-full rounded-[10px] bg-[#07050a] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-orange-400" />
                </div>
              </div>
              <div>
                <div className="font-display font-extrabold text-base tracking-wider text-white">
                  ANIME<span className="text-orange-400">PULSE</span>
                </div>
                <div className="text-[10px] font-mono-tech text-amber-300/90 tracking-widest">
                  3D ANIME COMMAND UNIVERSE
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              Free, accountless anime intelligence hub featuring {curatedCount}+ IMDb-verified classics &amp; underrated masterpieces, episode rankings, viewership boom peaks, genre scheduling, and live seasonal news.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono-tech bg-emerald-500/10 border border-emerald-400/30 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                ZERO SIGN-IN • 100% FREE
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono-tech bg-orange-500/12 border border-orange-400/35 text-orange-200">
                <Radio className="w-3 h-3 text-orange-400" />
                LIVE SYNC: {lastSyncLabel}
              </span>
            </div>
          </div>

          {/* Column 2: Explore Modules */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-mono-tech uppercase tracking-widest text-orange-300 font-bold">
              Explore Modules
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('discover')}
                  className="hover:text-orange-300 transition"
                >
                  Home Pulse &amp; 3D Coverflow
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('vault')}
                  className="hover:text-orange-300 transition"
                >
                  All Anime Universal Gallery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateVaultPreset({ underrated: true })}
                  className="hover:text-orange-300 transition inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  Underrated Gems Vault
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('oracle')}
                  className="hover:text-orange-300 transition"
                >
                  What Should I Watch? (Oracle)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('scheduler')}
                  className="hover:text-orange-300 transition"
                >
                  Genre Watch Scheduler
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('compare')}
                  className="hover:text-orange-300 transition"
                >
                  Side-by-Side Compare Arena
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('news')}
                  className="hover:text-orange-300 transition"
                >
                  Live Illustrated Anime News
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Genre Quick-Jumps */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-mono-tech uppercase tracking-widest text-orange-300 font-bold">
              Browse By Genre
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {FOOTER_GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => onNavigateVaultPreset({ genre })}
                  className="px-2.5 py-1 rounded-lg text-xs bg-white/[0.04] border border-white/10 text-slate-300 hover:border-orange-400/50 hover:text-orange-200 transition"
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* Column 4: Official Stream Partners */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-mono-tech uppercase tracking-widest text-orange-300 font-bold">
              Watch Officially
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              {STREAMING_PARTNERS.map((p) => (
                <li key={p.name}>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-orange-300 transition"
                  >
                    <span>{p.name}</span>
                    <ExternalLink className="w-3 h-3 opacity-65" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Meta & Back to Top */}
        <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-mono-tech text-[11px] text-slate-400">
              AnimePulse © 2026 • Local-only watchlists &amp; schedules • Zero tracking, zero accounts.
            </p>
            <p className="font-mono-tech text-[10px] text-slate-500">
              Telemetry powered by IMDb verified scores, AniList GraphQL Archive, TVmaze Episode Ratings &amp; ANN / MAL / AnimeCorner feeds.
            </p>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-mono-tech bg-orange-500/12 border border-orange-400/35 text-orange-200 hover:bg-orange-500/25 transition"
          >
            <span>Back to Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
