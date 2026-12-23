import {
  Activity,
  Brain,
  Calendar,
  Compass,
  Cpu,
  Globe,
  Newspaper,
  RefreshCw,
  Scale,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RenderQuality, SceneMode } from '../three/ParadoxScene';

interface NavbarProps {
  activeTab: SceneMode;
  onChangeTab: (tab: SceneMode) => void;
  scheduleCount: number;
  compareCount: number;
  quality: RenderQuality;
  onChangeQuality: (q: RenderQuality) => void;
  onOpenCommandPalette: () => void;
  autopilotSyncing: boolean;
  lastSyncLabel: string;
  onManualSync: () => void;
}

const TABS: Array<{ id: SceneMode; label: string; shortLabel: string; icon: typeof Compass }> = [
  { id: 'discover', label: 'Home', shortLabel: 'Home', icon: Compass },
  { id: 'vault', label: 'All Anime', shortLabel: 'Vault', icon: Globe },
  { id: 'oracle', label: 'What To Watch', shortLabel: 'Oracle', icon: Brain },
  { id: 'scheduler', label: 'Scheduler', shortLabel: 'Plan', icon: Calendar },
  { id: 'compare', label: 'Compare', shortLabel: 'Compare', icon: Scale },
  { id: 'news', label: 'Anime News', shortLabel: 'News', icon: Newspaper },
];

export function Navbar({
  activeTab,
  onChangeTab,
  scheduleCount,
  compareCount,
  quality,
  onChangeQuality,
  onOpenCommandPalette,
  autopilotSyncing,
  lastSyncLabel,
  onManualSync,
}: NavbarProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!controlsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setControlsOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setControlsOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [controlsOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-orange-500/20 bg-[#07050a]/85 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onChangeTab('discover')}
          className="flex items-center gap-2.5 text-left group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 via-amber-400 to-rose-500 p-[1.5px] shadow-lg shadow-orange-500/25">
            <div className="w-full h-full rounded-[10px] bg-[#07050a] flex items-center justify-center">
              <Activity className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="leading-tight">
            <div className="font-display font-extrabold text-sm sm:text-base tracking-wider text-white">
              ANIME<span className="text-orange-400">PULSE</span>
            </div>
            <div className="hidden sm:block text-[9px] font-mono-tech text-slate-400 tracking-widest">
              FREE • NO SIGN-IN
            </div>
          </div>
        </button>

        {/* Centered Segmented Nav Bar (Desktop) */}
        <nav
          aria-label="Primary sections"
          className="hidden lg:flex items-center gap-0.5 p-1 rounded-2xl bg-white/[0.03] border border-white/10 shadow-inner"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-bold shadow-md shadow-orange-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-slate-950' : 'text-orange-400/80'}`} />
                <span>{tab.label}</span>
                {tab.id === 'scheduler' && scheduleCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-tech font-bold ${
                      active ? 'bg-slate-950 text-orange-300' : 'bg-orange-500/25 text-orange-200'
                    }`}
                  >
                    {scheduleCount}
                  </span>
                )}
                {tab.id === 'compare' && compareCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-tech font-bold ${
                      active ? 'bg-slate-950 text-amber-300' : 'bg-amber-500/25 text-amber-200'
                    }`}
                  >
                    {compareCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact Right Action Cluster */}
        <div className="flex items-center gap-2 shrink-0 relative" ref={popoverRef}>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Quick Search (Ctrl+K or /)"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.04] border border-white/10 text-slate-200 hover:border-orange-400/50 hover:text-white transition"
          >
            <Search className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden sm:inline text-slate-300">Search</span>
            <kbd className="hidden xl:inline px-1.5 py-0.5 rounded bg-black/50 text-[10px] font-mono-tech text-slate-400 border border-white/10">
              ⌘K
            </kbd>
          </button>

          {/* Compact System Controls (Live Sync + 3D Engine) */}
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            aria-expanded={controlsOpen}
            aria-label="Live Feed & 3D Engine Controls"
            title="Live Sync & 3D Engine Settings"
            className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-mono-tech border transition ${
              controlsOpen
                ? 'bg-orange-500/20 border-orange-400/60 text-white'
                : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-orange-400/45 hover:text-white'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                autopilotSyncing
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
              }`}
            />
            <span className="hidden lg:inline text-[11px]">Live</span>
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
          </button>

          {/* Clean Dropdown Popover for Live Sync & 3D Quality */}
          {controlsOpen && (
            <div className="absolute right-0 top-12 w-72 rounded-2xl glass-panel-bright border border-orange-400/40 p-4 shadow-2xl space-y-4 z-50 animate-modal-pop">
              {/* Live Sync Status */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono-tech">
                  <span className="text-orange-300 font-bold">LIVE SYNC FEED</span>
                  <span className="text-emerald-300">{autopilotSyncing ? 'SYNCING...' : lastSyncLabel}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Refreshes latest anime news, key visuals, and seasonal broadcasts every 10 minutes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onManualSync();
                    setControlsOpen(false);
                  }}
                  className="w-full py-2 rounded-xl text-xs font-mono-tech font-bold bg-orange-500/20 text-orange-200 border border-orange-400/40 hover:bg-orange-500/30 transition inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${autopilotSyncing ? 'animate-spin' : ''}`} />
                  Sync News &amp; Seasonal Radar Now
                </button>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-amber-300 font-bold">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>3D BACKGROUND QUALITY</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['ultra', 'balanced', 'minimal'] as RenderQuality[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeQuality(mode)}
                      className={`py-1.5 rounded-lg text-[11px] font-mono-tech capitalize border transition ${
                        quality === mode
                          ? 'bg-orange-500 text-slate-950 border-orange-300 font-bold'
                          : 'bg-slate-900/70 text-slate-300 border-white/10 hover:border-orange-400/40'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Mobile & Tablet Navigation Strip */}
      <nav
        aria-label="Mobile sections"
        className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar px-3 pb-2.5 pt-0.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                active
                  ? 'bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 font-bold'
                  : 'bg-white/[0.04] text-slate-300 border border-white/10'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{tab.shortLabel}</span>
              {tab.id === 'scheduler' && scheduleCount > 0 && (
                <span className="text-[10px] font-mono-tech">({scheduleCount})</span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
