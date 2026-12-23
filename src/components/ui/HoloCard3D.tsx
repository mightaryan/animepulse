import { CalendarPlus, ExternalLink, Flame, Heart, Scale, Sparkles, Star, Users } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { PLATFORM_STYLES } from '../../services/streamingLocator';
import type { AnimeRecord } from '../../types/anime';

interface HoloCard3DProps {
  anime: AnimeRecord;
  onInspect: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (anime: AnimeRecord) => void;
  isCompared?: boolean;
  onToggleCompare?: (anime: AnimeRecord) => void;
  compact?: boolean;
}

function formatViewers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export function HoloCard3D({
  anime,
  onInspect,
  onQuickSchedule,
  isFavorite = false,
  onToggleFavorite,
  isCompared = false,
  onToggleCompare,
  compact = false,
}: HoloCard3DProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const ratingVal = (anime.imdbRating ?? anime.communityScore).toFixed(1);
  const topStreams = anime.streamingSources.slice(0, 3);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      onClick={() => onInspect(anime)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInspect(anime);
        }
      }}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(${
          tilt.active ? '8px' : '0px'
        })`,
      }}
      className={`group relative rounded-2xl overflow-hidden cursor-pointer transition-transform duration-200 ease-out glass-panel hover:border-orange-400/60 select-none will-change-transform ${
        compact ? 'w-[210px] sm:w-[230px] shrink-0' : 'w-full'
      }`}
    >
      {/* Molten Orange Holographic Glare */}
      <div
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 0.28 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(249, 115, 22, 0.58), transparent 64%)`,
        }}
      />

      {/* Poster */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-950">
        <img
          src={anime.coverImage}
          alt={anime.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07050a] via-[#07050a]/30 to-transparent" />

        {/* Top Chips */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5 z-10">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-tech font-bold bg-[#07050a]/85 text-amber-300 border border-amber-400/45 backdrop-blur-md">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>{anime.ratingSource === 'IMDb' ? 'IMDb' : 'AL'}</span>
            <span className="text-white">{ratingVal}</span>
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(anime)}
                aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                title={isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
                className={`p-1.5 rounded-full backdrop-blur-md border transition ${
                  isFavorite
                    ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                    : 'bg-black/60 border-white/15 text-slate-300 hover:border-orange-400/50 hover:text-white'
                }`}
              >
                <Heart className={`w-3 h-3 ${isFavorite ? 'fill-rose-400 text-rose-400' : ''}`} />
              </button>
            )}
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(anime)}
                aria-label={isCompared ? 'Remove from compare' : 'Add to compare'}
                title={isCompared ? 'Pinned in Compare Arena' : 'Compare Side-by-Side'}
                className={`p-1.5 rounded-full backdrop-blur-md border transition ${
                  isCompared
                    ? 'bg-orange-500/35 border-orange-400 text-orange-100'
                    : 'bg-black/60 border-white/15 text-slate-300 hover:border-orange-400/50 hover:text-white'
                }`}
              >
                <Scale className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Status / Gem Pill */}
        <div className="absolute top-11 left-2.5 z-10">
          {anime.isUnderratedGem ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-semibold bg-emerald-950/90 text-emerald-300 border border-emerald-400/40 backdrop-blur-md">
              <Sparkles className="w-2.5 h-2.5" />
              UNDERRATED
            </span>
          ) : anime.status === 'RELEASING' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-semibold bg-orange-950/90 text-orange-200 border border-orange-400/50 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
              ON AIR
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-semibold bg-black/75 text-orange-200 border border-orange-400/35 backdrop-blur-md">
              <Flame className="w-2.5 h-2.5 text-orange-400" />
              BOOM {anime.boomPeakScore}
            </span>
          )}
        </div>

        {/* Title & Genres */}
        <div className="absolute bottom-0 inset-x-0 p-3 z-10">
          <div className="flex flex-wrap gap-1 mb-1.5">
            {anime.genres.slice(0, 2).map((genre) => (
              <span
                key={genre}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono-tech bg-orange-500/20 text-orange-200 border border-orange-400/20 backdrop-blur-sm"
              >
                {genre}
              </span>
            ))}
          </div>
          <h3 className="font-heading font-bold text-sm sm:text-[15px] text-white line-clamp-2 leading-snug group-hover:text-orange-300 transition-colors">
            {anime.title}
          </h3>
        </div>
      </div>

      {/* Footer Telemetry */}
      <div className="p-3 space-y-2.5 bg-[#0d090f]/95 border-t border-orange-500/15">
        <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-300">
          <span className="inline-flex items-center gap-1" title="Tracked Viewers">
            <Users className="w-3.5 h-3.5 text-orange-400" />
            {formatViewers(anime.totalViewers)}
          </span>
          <span className="text-slate-400">
            {anime.episodes ? `${anime.episodes} ep` : anime.format} • {anime.seasonYear ?? '—'}
          </span>
        </div>

        {/* Platform Pills & Plan Button */}
        <div
          className="flex items-center justify-between gap-1.5 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1 flex-wrap">
            {topStreams.map((src) => {
              const style = PLATFORM_STYLES[src.platform];
              return (
                <a
                  key={src.platform}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Watch on ${src.platform}`}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono-tech font-semibold border transition ${style.badgeClass}`}
                >
                  {style.shortTag}
                  <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                </a>
              );
            })}
          </div>

          <button
            type="button"
            title="Add to Genre Schedule"
            onClick={() => onQuickSchedule(anime)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono-tech font-semibold bg-orange-500/15 text-orange-300 border border-orange-400/35 hover:bg-orange-500/30 transition shrink-0"
          >
            <CalendarPlus className="w-3 h-3" />
            <span>PLAN</span>
          </button>
        </div>
      </div>
    </div>
  );
}
