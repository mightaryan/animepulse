import { Award, Flame, Play, Scale, Sparkles, Star, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import type { AnimeRecord } from '../../types/anime';

interface CompareArenaProps {
  catalog: AnimeRecord[];
  pinnedIds: number[];
  onInspect: (anime: AnimeRecord) => void;
}

export function CompareArena({ catalog, pinnedIds, onInspect }: CompareArenaProps) {
  const defaultLeft =
    catalog.find((a) => a.id === pinnedIds[0]) ??
    catalog.find((a) => a.title.includes('Attack on Titan')) ??
    catalog[0];
  const defaultRight =
    catalog.find((a) => a.id === pinnedIds[1]) ??
    catalog.find((a) => a.title.includes('Frieren')) ??
    catalog[1] ??
    catalog[0];

  const [leftId, setLeftId] = useState<number>(defaultLeft?.id ?? 0);
  const [rightId, setRightId] = useState<number>(defaultRight?.id ?? 0);

  const left = catalog.find((a) => a.id === leftId) ?? defaultLeft;
  const right = catalog.find((a) => a.id === rightId) ?? defaultRight;

  if (!left || !right) return null;

  const leftScore = left.imdbRating ?? left.communityScore;
  const rightScore = right.imdbRating ?? right.communityScore;

  const rows = [
    {
      label: 'IMDb / Consensus Rating',
      lVal: leftScore,
      rVal: rightScore,
      lText: `${leftScore.toFixed(1)} / 10 (${left.ratingSource})`,
      rText: `${rightScore.toFixed(1)} / 10 (${right.ratingSource})`,
      icon: Star,
    },
    {
      label: 'Total Viewers Tracked',
      lVal: left.totalViewers,
      rVal: right.totalViewers,
      lText: left.totalViewers.toLocaleString(),
      rText: right.totalViewers.toLocaleString(),
      icon: Users,
    },
    {
      label: 'Boom Peak Velocity',
      lVal: left.boomPeakScore,
      rVal: right.boomPeakScore,
      lText: `${left.boomPeakScore}/100`,
      rText: `${right.boomPeakScore}/100`,
      icon: Flame,
    },
    {
      label: 'Watcher Completion Rate',
      lVal: left.ux.completionRate,
      rVal: right.ux.completionRate,
      lText: `${left.ux.completionRate}%`,
      rText: `${right.ux.completionRate}%`,
      icon: Award,
    },
    {
      label: 'Binge Retention Index',
      lVal: left.ux.bingeIndex,
      rVal: right.ux.bingeIndex,
      lText: `${left.ux.bingeIndex}/100`,
      rText: `${right.ux.bingeIndex}/100`,
      icon: Trophy,
    },
    {
      label: 'Underrated Gem Index',
      lVal: left.ux.underratedIndex,
      rVal: right.ux.underratedIndex,
      lText: `${left.ux.underratedIndex}%`,
      rText: `${right.ux.underratedIndex}%`,
      icon: Sparkles,
    },
  ];

  return (
    <section className="space-y-6 animate-pulse-enter">
      <div className="glass-panel-bright rounded-3xl p-5 sm:p-7 space-y-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-orange-300 mb-1">
            <Scale className="w-4 h-4" />
            <span>DECISION ARENA • HEAD-TO-HEAD TELEMETRY COMPARISON</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Compare Any Two Anime Side-by-Side
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Stuck between two shows? Compare IMDb ratings, viewer counts, completion rates, boom peaks, and streaming platforms instantly.
          </p>
        </div>

        {/* Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: 'CONTESTANT ALPHA', value: left.id, setter: setLeftId, anime: left },
            { label: 'CONTESTANT OMEGA', value: right.id, setter: setRightId, anime: right },
          ].map((slot) => (
            <div
              key={slot.label}
              className="rounded-2xl p-4 bg-slate-950/75 border border-orange-500/25 space-y-3"
            >
              <label className="block text-[10px] font-mono-tech text-orange-300 tracking-widest">
                {slot.label}
              </label>
              <select
                value={slot.value}
                onChange={(e) => slot.setter(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-sm text-white"
              >
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (★ {(c.imdbRating ?? c.communityScore).toFixed(1)})
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-3.5">
                <img
                  src={slot.anime.coverImage}
                  alt={slot.anime.title}
                  onClick={() => onInspect(slot.anime)}
                  className="w-20 h-28 rounded-xl object-cover cursor-pointer border border-orange-400/35 shrink-0"
                />
                <div className="min-w-0 space-y-1.5">
                  <h3
                    onClick={() => onInspect(slot.anime)}
                    className="font-heading font-bold text-base text-white hover:text-orange-300 cursor-pointer line-clamp-2"
                  >
                    {slot.anime.title}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {slot.anime.studio} • {slot.anime.episodes ?? '?'} eps • {slot.anime.seasonYear ?? '—'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {slot.anime.streamingSources.slice(0, 2).map((s) => (
                      <a
                        key={s.platform}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono-tech font-bold bg-orange-500/20 text-orange-200 border border-orange-400/35 hover:bg-orange-500/30"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        {s.platform}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Matrix */}
        <div className="space-y-2.5">
          {rows.map((row) => {
            const Icon = row.icon;
            const leftWins = row.lVal > row.rVal;
            const rightWins = row.rVal > row.lVal;
            const max = Math.max(row.lVal, row.rVal, 1);
            return (
              <div
                key={row.label}
                className="rounded-2xl p-3.5 bg-slate-950/70 border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono-tech">
                  <span className={leftWins ? 'text-orange-300 font-bold' : 'text-slate-300'}>
                    {row.lText} {leftWins ? '▲' : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-400 uppercase text-[10px]">
                    <Icon className="w-3.5 h-3.5 text-orange-400" />
                    {row.label}
                  </span>
                  <span className={rightWins ? 'text-amber-300 font-bold' : 'text-slate-300'}>
                    {rightWins ? '▲ ' : ''}{row.rText}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 h-2">
                  <div className="rounded-full bg-slate-800 overflow-hidden flex justify-end">
                    <div
                      className={`h-full rounded-full ${
                        leftWins
                          ? 'bg-gradient-to-l from-orange-500 to-amber-400'
                          : 'bg-slate-600'
                      }`}
                      style={{ width: `${Math.max(12, Math.round((row.lVal / max) * 100))}%` }}
                    />
                  </div>
                  <div className="rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        rightWins
                          ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                          : 'bg-slate-600'
                      }`}
                      style={{ width: `${Math.max(12, Math.round((row.rVal / max) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
