import { ChevronLeft, ChevronRight, Flame, Play, Sparkles, Star, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AnimeRecord } from '../../types/anime';

interface Hero3DCoverflowProps {
  items: AnimeRecord[];
  onSelectAnime: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
}

export function Hero3DCoverflow({ items, onSelectAnime, onQuickSchedule }: Hero3DCoverflowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);

  const safeItems = items.slice(0, 7);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!autoSpin || safeItems.length <= 1 || prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeItems.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoSpin, safeItems.length]);

  if (safeItems.length === 0) return null;

  const active = safeItems[activeIndex % safeItems.length];
  const primaryStream = active.streamingSources[0];

  const getOffset = (idx: number) => {
    const len = safeItems.length;
    let diff = idx - activeIndex;
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
    return diff;
  };

  return (
    <div
      className="relative w-full py-2"
      onMouseEnter={() => setAutoSpin(false)}
      onMouseLeave={() => setAutoSpin(true)}
    >
      {/* 3D Perspective Stage */}
      <div className="relative h-[350px] sm:h-[395px] w-full flex items-center justify-center perspective-1200 overflow-visible">
        {safeItems.map((item, idx) => {
          const offset = getOffset(idx);
          const abs = Math.abs(offset);
          if (abs > 2) return null;

          const translateX = offset * 140;
          const translateZ = -abs * 130;
          const rotateY = offset * -23;
          const scale = 1 - abs * 0.14;
          const opacity = abs === 0 ? 1 : abs === 1 ? 0.74 : 0.36;
          const isCenter = offset === 0;

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => (isCenter ? onSelectAnime(item) : setActiveIndex(idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isCenter) onSelectAnime(item);
                  else setActiveIndex(idx);
                }
              }}
              style={{
                transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 30 - abs * 10,
              }}
              className={`absolute w-[210px] sm:w-[245px] h-[315px] sm:h-[360px] rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 ease-out preserve-3d will-change-transform ${
                isCenter
                  ? 'ring-2 ring-orange-400/85 shadow-[0_26px_80px_-15px_rgba(249,115,22,0.52)]'
                  : 'ring-1 ring-white/15 shadow-2xl hover:opacity-90'
              }`}
            >
              <img
                src={item.coverImage}
                alt={item.title}
                className="w-full h-full object-cover"
                loading="eager"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-[#07050a]/28 to-transparent" />

              {/* Top Telemetry Chips */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-tech font-bold bg-black/75 text-amber-300 border border-amber-400/45 backdrop-blur-md">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {item.ratingSource} {(item.imdbRating ?? item.communityScore).toFixed(1)}
                </span>
                {item.isUnderratedGem ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-mono-tech font-semibold bg-emerald-950/85 text-emerald-300 border border-emerald-400/40 backdrop-blur-md">
                    <Sparkles className="w-3 h-3" />
                    GEM
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-mono-tech font-semibold bg-orange-950/85 text-orange-200 border border-orange-400/45 backdrop-blur-md">
                    <Flame className="w-3 h-3 text-orange-400" />
                    PEAK {item.boomPeakScore}
                  </span>
                )}
              </div>

              {/* Bottom Title HUD */}
              <div className="absolute bottom-0 inset-x-0 p-3.5 text-left">
                <p className="text-[10px] font-mono-tech uppercase tracking-widest text-orange-300 mb-0.5">
                  {item.genres.slice(0, 2).join(' • ')}
                </p>
                <h3 className="font-heading font-bold text-sm sm:text-base text-white line-clamp-2 leading-snug">
                  {item.title}
                </h3>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300 font-mono-tech">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3 text-orange-400" />
                    {(item.totalViewers / 1000).toFixed(0)}K
                  </span>
                  <span>{item.episodes ?? '?'} eps</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Stage Controls */}
        <button
          type="button"
          onClick={() => setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length)}
          aria-label="Previous featured anime"
          className="absolute left-1 sm:left-4 z-40 p-2.5 rounded-full glass-panel-bright text-orange-200 hover:text-white hover:scale-105 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setActiveIndex((prev) => (prev + 1) % safeItems.length)}
          aria-label="Next featured anime"
          className="absolute right-1 sm:right-4 z-40 p-2.5 rounded-full glass-panel-bright text-orange-200 hover:text-white hover:scale-105 transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Active Spotlight Action Bar */}
      <div className="mt-2.5 glass-panel rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 border border-orange-500/20">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono-tech text-orange-300">
            <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping" />
            <span>BOOM PEAK: {active.boomPeakLabel}</span>
          </div>
          <p className="text-xs text-slate-300 truncate max-w-md mt-0.5">
            {active.studio} • {active.seasonYear ?? 'Classic'} • {active.ux.completionRate}% completion rate
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {primaryStream && (
            <a
              href={primaryStream.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 text-slate-950 hover:brightness-110 transition shadow-lg shadow-orange-500/25"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Watch on {primaryStream.platform}
            </a>
          )}
          <button
            type="button"
            onClick={() => onSelectAnime(active)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-orange-400/40 bg-orange-500/12 text-orange-200 hover:bg-orange-500/25 transition"
          >
            Episodes &amp; Telemetry
          </button>
          <button
            type="button"
            onClick={() => onQuickSchedule(active)}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/25 transition"
          >
            + Schedule
          </button>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {safeItems.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Select ${item.title}`}
            onClick={() => setActiveIndex(idx)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === activeIndex ? 'w-7 bg-orange-400' : 'w-2 bg-slate-600 hover:bg-orange-300/60'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
