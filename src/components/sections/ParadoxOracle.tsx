import {
  Brain,
  CalendarCheck,
  CalendarPlus,
  Compass,
  Dices,
  Flame,
  Play,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { recommendFromExperience } from '../../services/recommender';
import type { AnimeRecord, OraclePreferences, PlatformName } from '../../types/anime';

interface ParadoxOracleProps {
  catalog: AnimeRecord[];
  onInspect: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
  onScheduleBatch: (items: AnimeRecord[]) => void;
}

const MOODS: Array<{ id: OraclePreferences['mood']; label: string; desc: string }> = [
  { id: 'mind-bending', label: 'Mind-Bending Paradox', desc: 'Time loops, twists & brain-melting reveals' },
  { id: 'adrenaline', label: 'Pure Adrenaline', desc: 'Peak sakuga fights, clutch sports & momentum' },
  { id: 'dark-paradox', label: 'Dark Seinen Noir', desc: 'Psychological duels, survival & moral gray' },
  { id: 'emotional', label: 'Deep Emotional Catharsis', desc: 'Human connection, tragedy & unforgettable OSTs' },
  { id: 'chill-cozy', label: 'Meditative & Cozy', desc: 'Atmospheric folklore, healing & zero stress' },
  { id: 'epic-journey', label: 'Grand World Odyssey', desc: 'Massive lore, adventure & evolving stakes' },
];

const ORACLE_GENRES = [
  'Action',
  'Psychological',
  'Sci-Fi',
  'Mystery',
  'Thriller',
  'Drama',
  'Fantasy',
  'Adventure',
  'Sports',
  'Slice of Life',
];

export function ParadoxOracle({
  catalog,
  onInspect,
  onQuickSchedule,
  onScheduleBatch,
}: ParadoxOracleProps) {
  const [prefs, setPrefs] = useState<OraclePreferences>({
    mood: 'mind-bending',
    genres: [],
    underratedMode: 'any',
    lengthPref: 'any',
    minRating: 7.8,
    platformFilter: 'Any',
  });

  const matches = useMemo(() => recommendFromExperience(catalog, prefs, 6), [catalog, prefs]);
  const topPick = matches[0];
  const alternates = matches.slice(1);

  const toggleGenre = (genre: string) => {
    setPrefs((p) => ({
      ...p,
      genres: p.genres.includes(genre) ? p.genres.filter((g) => g !== genre) : [...p.genres, genre],
    }));
  };

  const handleSurpriseMe = () => {
    const pool = catalog.filter((a) => (a.imdbRating ?? a.communityScore) >= 8.0);
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onInspect(pick);
  };

  return (
    <section className="space-y-6 animate-pulse-enter">
      <div className="glass-panel-bright rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-orange-300 mb-1">
              <Brain className="w-4 h-4 text-orange-400" />
              <span>ANIMEPULSE ORACLE • ZERO CHOICE PARALYSIS • FREE FOR ALL</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              What Anime Should You Watch Next?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Driven by watcher completion rates, binge pull, viewership consensus, and underrated gem discovery — zero sign-in required.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-mono-tech font-bold bg-orange-500/20 text-orange-200 border border-orange-400/40 hover:bg-orange-500/30 transition"
            >
              <Dices className="w-4 h-4" />
              Surprise Me (8.0+)
            </button>
            {matches.length >= 3 && (
              <button
                type="button"
                onClick={() => onScheduleBatch(matches.slice(0, 3).map((m) => m.anime))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-mono-tech font-bold bg-amber-400/15 text-amber-200 border border-amber-400/40 hover:bg-amber-400/25 transition"
              >
                <CalendarCheck className="w-4 h-4" />
                Add Top 3 to Week
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono-tech text-orange-300 uppercase tracking-wider">
            1. Select Your Current Mood
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {MOODS.map((m) => {
              const active = prefs.mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, mood: m.id }))}
                  className={`text-left p-3.5 rounded-2xl border transition ${
                    active
                      ? 'bg-gradient-to-br from-orange-500/25 to-amber-500/20 border-orange-400/70 shadow-lg shadow-orange-500/15'
                      : 'bg-slate-950/65 border-white/10 hover:border-orange-400/40'
                  }`}
                >
                  <div className="font-heading font-bold text-sm text-white">{m.label}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{m.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-mono-tech text-slate-400 mb-1">
              DISCOVERY MODE
            </label>
            <select
              value={prefs.underratedMode}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  underratedMode: e.target.value as OraclePreferences['underratedMode'],
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-white"
            >
              <option value="any">Balanced (Titans + Gems)</option>
              <option value="gems-only">Underrated Gems Only</option>
              <option value="mainstream-titans">High-Viewership Titans</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono-tech text-slate-400 mb-1">
              COMMITMENT LENGTH
            </label>
            <select
              value={prefs.lengthPref}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  lengthPref: e.target.value as OraclePreferences['lengthPref'],
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-white"
            >
              <option value="any">Any Episode Count</option>
              <option value="short-binge">Short Sprint (≤ 16 eps)</option>
              <option value="mid-series">Mid Series (17–45 eps)</option>
              <option value="long-saga">Long Saga (46+ eps)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono-tech text-slate-400 mb-1">
              STREAMING PLATFORM
            </label>
            <select
              value={prefs.platformFilter}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  platformFilter: e.target.value as PlatformName | 'Any',
                }))
              }
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/85 border border-white/15 text-xs sm:text-sm text-white"
            >
              <option value="Any">Any Platform</option>
              <option value="Crunchyroll">Crunchyroll</option>
              <option value="Netflix">Netflix</option>
              <option value="Prime Video">Prime Video</option>
              <option value="JioHotstar">JioHotstar</option>
              <option value="Hulu">Hulu</option>
              <option value="HIDIVE">HIDIVE</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono-tech text-slate-400 mb-1">
              MIN RATING: {prefs.minRating.toFixed(1)}+
            </label>
            <input
              type="range"
              min={7.0}
              max={8.9}
              step={0.1}
              value={prefs.minRating}
              onChange={(e) => setPrefs((p) => ({ ...p, minRating: Number(e.target.value) }))}
              className="w-full accent-orange-400 mt-2.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono-tech text-slate-400 mr-1">OPTIONAL GENRE LOCK:</span>
          {ORACLE_GENRES.map((g) => {
            const active = prefs.genres.includes(g);
            return (
              <button
                key={g}
                type="button"
                onClick={() => toggleGenre(g)}
                className={`px-2.5 py-1 rounded-full text-xs border transition ${
                  active
                    ? 'bg-orange-400 text-slate-950 border-orange-300 font-bold'
                    : 'bg-slate-900/70 text-slate-300 border-white/10 hover:border-orange-400/50'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {topPick && (
        <div className="relative rounded-3xl overflow-hidden glass-panel-bright border border-orange-400/45 p-5 sm:p-7">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 lg:col-span-3">
              <div
                onClick={() => onInspect(topPick.anime)}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer ring-2 ring-orange-400/60 shadow-2xl group"
              >
                <img
                  src={topPick.anime.coverImage}
                  alt={topPick.anime.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-orange-500 text-slate-950 text-xs font-mono-tech font-extrabold">
                  {topPick.matchScore}% PULSE MATCH
                </div>
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono-tech font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {topPick.anime.ratingSource}{' '}
                  {(topPick.anime.imdbRating ?? topPick.anime.communityScore).toFixed(1)}/10
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-mono-tech bg-white/10 text-orange-200 inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-orange-400" />
                  {topPick.anime.totalViewers.toLocaleString()} watchers
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-mono-tech bg-rose-500/15 text-rose-300 border border-rose-400/30 inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  Boom Peak {topPick.anime.boomPeakScore}/100
                </span>
                {topPick.anime.isUnderratedGem && (
                  <span className="px-3 py-1 rounded-full text-xs font-mono-tech bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    UNDERRATED GEM
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs font-mono-tech text-orange-300 uppercase tracking-widest mb-1">
                  #1 RECOMMENDED FOR YOUR EXPERIENCE PROFILE
                </p>
                <h3 className="font-display font-bold text-2xl sm:text-4xl text-white">
                  {topPick.anime.title}
                </h3>
                <p className="text-xs font-mono-tech text-amber-300 mt-1">
                  {topPick.experienceSummary}
                </p>
              </div>

              <p className="text-sm text-slate-300 line-clamp-3">{topPick.anime.synopsis}</p>

              <div className="flex flex-wrap gap-2">
                {topPick.reasons.map((r) => (
                  <span
                    key={r}
                    className="px-3 py-1.5 rounded-xl text-xs bg-slate-900/80 border border-orange-400/30 text-orange-200"
                  >
                    ✓ {r}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {topPick.anime.streamingSources[0] && (
                  <a
                    href={topPick.anime.streamingSources[0].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 text-slate-950 hover:brightness-110 transition shadow-lg shadow-orange-500/25"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Watch Directly on {topPick.anime.streamingSources[0].platform}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onInspect(topPick.anime)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-orange-400/40 bg-orange-500/12 text-orange-200 hover:bg-orange-500/25 transition"
                >
                  Episode Rankings &amp; All Streams
                </button>
                <button
                  type="button"
                  onClick={() => onQuickSchedule(topPick.anime)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20 transition"
                >
                  <CalendarPlus className="w-4 h-4" />
                  Schedule This
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {alternates.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-heading font-bold text-slate-200">
            <Compass className="w-4 h-4 text-orange-400" />
            <span>Alternate High-Confidence Recommendations</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {alternates.map((m) => (
              <div
                key={m.anime.id}
                onClick={() => onInspect(m.anime)}
                className="glass-panel rounded-2xl p-4 cursor-pointer hover:border-orange-400/55 transition flex gap-3.5"
              >
                <img
                  src={m.anime.coverImage}
                  alt={m.anime.title}
                  className="w-20 h-28 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech">
                      <span className="text-orange-300 font-bold">{m.matchScore}% MATCH</span>
                      <span className="text-amber-300">
                        ★ {(m.anime.imdbRating ?? m.anime.communityScore).toFixed(1)}
                      </span>
                    </div>
                    <h4 className="font-heading font-bold text-sm text-white line-clamp-2 mt-1">
                      {m.anime.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {m.reasons[0] || m.experienceSummary}
                    </p>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {m.anime.streamingSources[0] && (
                      <a
                        href={m.anime.streamingSources[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-mono-tech text-orange-300 hover:underline"
                      >
                        ▶ {m.anime.streamingSources[0].platform}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onQuickSchedule(m.anime)}
                      className="px-2 py-1 rounded-lg text-[10px] font-mono-tech bg-orange-500/15 text-orange-200 border border-orange-400/35 hover:bg-orange-500/25"
                    >
                      + PLAN
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
