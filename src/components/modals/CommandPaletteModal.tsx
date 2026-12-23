import { ArrowRight, Globe, Loader2, Search, Sparkles, Star, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchUniversalAnimePage } from '../../services/animeApi';
import type { AnimeRecord } from '../../types/anime';
import type { SceneMode } from '../three/ParadoxScene';

interface CommandPaletteModalProps {
  open: boolean;
  catalog: AnimeRecord[];
  onClose: () => void;
  onSelectAnime: (anime: AnimeRecord) => void;
  onNavigateTab: (tab: SceneMode) => void;
}

export function CommandPaletteModal({
  open,
  catalog,
  onClose,
  onSelectAnime,
  onNavigateTab,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [liveHits, setLiveHits] = useState<AnimeRecord[]>([]);
  const [searchingLive, setSearchingLive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.slice(0, 6);
    return catalog
      .filter((a) =>
        `${a.title} ${a.romajiTitle} ${a.studio} ${a.genres.join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [catalog, query]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 3 || localMatches.length >= 4) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearchingLive(true);
      fetchUniversalAnimePage({ search: q, perPage: 6, sort: 'POPULARITY_DESC' })
        .then((res) => {
          if (!cancelled) setLiveHits(res.items);
        })
        .catch(() => {
          if (!cancelled) setLiveHits([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingLive(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, localMatches.length]);

  if (!open) return null;

  const displayed = mergePaletteResults(localMatches, query.trim().length >= 3 ? liveHits : []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-3 bg-black/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="AnimePulse quick command search"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl glass-panel-bright border border-orange-400/45 overflow-hidden shadow-[0_24px_80px_rgba(249,115,22,0.3)] animate-modal-pop"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-5 h-5 text-orange-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any anime, studio, genre, or jump to a section..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-slate-500 focus:outline-none"
          />
          {searchingLive && <Loader2 className="w-4 h-4 text-orange-400 animate-spin" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Section Shortcuts */}
        <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center gap-1.5 bg-black/30">
          <span className="text-[10px] font-mono-tech text-slate-400 mr-1">JUMP TO:</span>
          {(
            [
              ['discover', 'Home Pulse'],
              ['vault', 'All Anime Vault'],
              ['oracle', 'What To Watch'],
              ['scheduler', 'Genre Scheduler'],
              ['compare', 'Compare Arena'],
              ['news', 'Live News'],
            ] as Array<[SceneMode, string]>
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                onNavigateTab(tab);
                onClose();
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech bg-orange-500/12 text-orange-200 border border-orange-400/25 hover:bg-orange-500/25 transition"
            >
              {label}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-3 space-y-1.5">
          {displayed.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matches yet — try typing a full title or switch to All Anime Global Archive.
            </div>
          ) : (
            displayed.map((anime) => (
              <button
                key={anime.id}
                type="button"
                onClick={() => {
                  onSelectAnime(anime);
                  onClose();
                }}
                className="w-full text-left p-2.5 rounded-2xl hover:bg-orange-500/15 border border-transparent hover:border-orange-400/35 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={anime.coverImage}
                    alt={anime.title}
                    className="w-10 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-sm text-white truncate">
                      {anime.title}
                    </div>
                    <div className="text-[11px] font-mono-tech text-slate-400 truncate">
                      {anime.studio} • {anime.genres.slice(0, 3).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {anime.isUnderratedGem && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech bg-emerald-500/20 text-emerald-300 border border-emerald-400/35 inline-flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" /> GEM
                    </span>
                  )}
                  <span className="text-xs font-mono-tech text-amber-300 inline-flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {(anime.imdbRating ?? anime.communityScore).toFixed(1)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-orange-400" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/10 bg-black/40 flex items-center justify-between text-[11px] font-mono-tech text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-orange-400" />
            Curated + Live AniList Global Index
          </span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
}

function mergePaletteResults(local: AnimeRecord[], live: AnimeRecord[]): AnimeRecord[] {
  const seen = new Set(local.map((a) => a.id));
  return [...local, ...live.filter((a) => !seen.has(a.id))].slice(0, 10);
}
