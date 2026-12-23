import {
  Activity,
  Award,
  CalendarPlus,
  Check,
  ExternalLink,
  Flame,
  Heart,
  ListOrdered,
  Play,
  Scale,
  Share2,
  Sparkles,
  Star,
  TrendingUp,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fetchLiveEpisodesForAnime } from '../../services/animeApi';
import { findSimilarByExperience } from '../../services/recommender';
import { DAY_SLOTS, WEEK_DAYS } from '../../services/scheduler';
import type { AnimeRecord, EpisodeMetric, WeekDay } from '../../types/anime';
import { PlatformPills } from '../ui/PlatformPills';

interface AnimeDetailModalProps {
  anime: AnimeRecord | null;
  catalog: AnimeRecord[];
  isFavorite: boolean;
  isCompared: boolean;
  onClose: () => void;
  onSelectAnime: (anime: AnimeRecord) => void;
  onToggleFavorite: (anime: AnimeRecord) => void;
  onToggleCompare: (anime: AnimeRecord) => void;
  onAddToSchedule: (anime: AnimeRecord, day: WeekDay, slotLabel: string, epsPerSession: number) => void;
}

export function AnimeDetailModal({
  anime,
  catalog,
  isFavorite,
  isCompared,
  onClose,
  onSelectAnime,
  onToggleFavorite,
  onToggleCompare,
  onAddToSchedule,
}: AnimeDetailModalProps) {
  if (!anime) return null;
  return (
    <AnimeDetailDialog
      key={anime.id}
      anime={anime}
      catalog={catalog}
      isFavorite={isFavorite}
      isCompared={isCompared}
      onClose={onClose}
      onSelectAnime={onSelectAnime}
      onToggleFavorite={onToggleFavorite}
      onToggleCompare={onToggleCompare}
      onAddToSchedule={onAddToSchedule}
    />
  );
}

interface AnimeDetailDialogProps {
  anime: AnimeRecord;
  catalog: AnimeRecord[];
  isFavorite: boolean;
  isCompared: boolean;
  onClose: () => void;
  onSelectAnime: (anime: AnimeRecord) => void;
  onToggleFavorite: (anime: AnimeRecord) => void;
  onToggleCompare: (anime: AnimeRecord) => void;
  onAddToSchedule: (anime: AnimeRecord, day: WeekDay, slotLabel: string, epsPerSession: number) => void;
}

function AnimeDetailDialog({
  anime,
  catalog,
  isFavorite,
  isCompared,
  onClose,
  onSelectAnime,
  onToggleFavorite,
  onToggleCompare,
  onAddToSchedule,
}: AnimeDetailDialogProps) {
  const needsLiveEpisodes = anime.format !== 'MOVIE';
  const [epMode, setEpMode] = useState<'ranked' | 'chronological'>('ranked');
  const [liveEpisodes, setLiveEpisodes] = useState<EpisodeMetric[]>(anime.episodeMetrics);
  const [resolvedImdbId, setResolvedImdbId] = useState<string | null>(anime.imdbId ?? null);
  const [loadingEpisodes, setLoadingEpisodes] = useState(
    needsLiveEpisodes && anime.episodeMetrics.length <= 3
  );

  const [showScheduleBox, setShowScheduleBox] = useState(false);
  const [pickedDay, setPickedDay] = useState<WeekDay>('Sat');
  const [pickedSlot, setPickedSlot] = useState<string>(DAY_SLOTS[2]);
  const [pickedEps, setPickedEps] = useState(2);
  const [scheduledToast, setScheduledToast] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!needsLiveEpisodes) return;
    let cancelled = false;
    fetchLiveEpisodesForAnime(anime)
      .then((res) => {
        if (!cancelled) {
          if (res.episodes.length > 0) setLiveEpisodes(res.episodes);
          if (res.imdbId) setResolvedImdbId(res.imdbId);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisodes(false);
      });
    return () => {
      cancelled = true;
    };
  }, [anime, needsLiveEpisodes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const sortedEpisodes = useMemo(() => {
    if (liveEpisodes.length === 0) return [];
    const copy = [...liveEpisodes];
    if (epMode === 'ranked') {
      return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.number - b.number);
    }
    return copy.sort((a, b) => a.number - b.number);
  }, [liveEpisodes, epMode]);

  const similarPicks = useMemo(() => findSimilarByExperience(anime, catalog, 4), [anime, catalog]);

  const scoreVal = (anime.imdbRating ?? anime.communityScore).toFixed(1);
  const peakEp = [...liveEpisodes].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
  const imdbLookupUrl = resolvedImdbId
    ? `https://www.imdb.com/title/${resolvedImdbId}/`
    : `https://www.imdb.com/find/?q=${encodeURIComponent(anime.title)}`;

  const handleCopyShare = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?anime=${anime.id}`;
    void navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  // Boom Curve SVG Coordinates
  const curvePts = anime.boomCurve;
  const svgW = 540;
  const svgH = 125;
  const stepX = curvePts.length > 1 ? svgW / (curvePts.length - 1) : svgW;
  const polylinePts = curvePts
    .map((pt, i) => {
      const x = Math.round(i * stepX);
      const y = Math.round(svgH - (pt.hypeIndex / 100) * (svgH - 24) - 12);
      return `${x},${y}`;
    })
    .join(' ');
  const areaPts = `0,${svgH} ${polylinePts} ${svgW},${svgH}`;

  const uxBars = [
    { label: 'Completion Rate', val: anime.ux.completionRate },
    { label: 'Binge Pull', val: anime.ux.bingeIndex },
    { label: 'Rewatch Appeal', val: anime.ux.rewatchAppeal },
    { label: 'Emotional Impact', val: anime.ux.emotionalImpact },
    { label: 'Plot Complexity', val: anime.ux.complexity },
    { label: 'Underrated Index', val: anime.ux.underratedIndex },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/82 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${anime.title} telemetry and streaming options`}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl glass-panel-bright text-slate-100 shadow-[0_0_90px_rgba(249,115,22,0.28)] animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-4 float-right mr-4 mt-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(anime)}
            title={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
            className={`p-2.5 rounded-full border transition ${
              isFavorite
                ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                : 'bg-slate-900/85 border-white/15 text-slate-200 hover:border-orange-400'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-400 text-rose-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(anime)}
            title="Pin to Compare Arena"
            className={`p-2.5 rounded-full border transition ${
              isCompared
                ? 'bg-orange-500/35 border-orange-400 text-orange-100'
                : 'bg-slate-900/85 border-white/15 text-slate-200 hover:border-orange-400'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCopyShare}
            title="Copy direct AnimePulse link"
            className="p-2.5 rounded-full bg-slate-900/85 border border-white/15 text-slate-200 hover:border-orange-400 transition"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2.5 rounded-full bg-slate-900/85 border border-white/15 text-slate-200 hover:text-white hover:border-orange-400 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Banner Header */}
        <div className="relative h-52 sm:h-64 w-full overflow-hidden rounded-t-3xl bg-slate-950">
          <img
            src={anime.bannerImage || anime.coverImage}
            alt=""
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b080d] via-[#0b080d]/65 to-transparent" />
          <div className="absolute bottom-4 left-5 right-14 flex items-end gap-4">
            <img
              src={anime.coverImage}
              alt={anime.title}
              className="hidden sm:block w-28 h-40 rounded-xl object-cover border border-orange-400/50 shadow-2xl shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-tech font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40 inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {anime.ratingSource} {scoreVal}/10
                </span>
                {anime.isUnderratedGem && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-tech font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    UNDERRATED GEM • {anime.ux.underratedIndex}%
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-tech bg-white/10 text-orange-200">
                  {anime.format} • {anime.episodes ?? '?'} eps • {anime.seasonYear ?? '—'}
                </span>
              </div>
              <h2 className="font-display font-bold text-xl sm:text-3xl text-white leading-tight">
                {anime.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {anime.studio} • {anime.genres.join(' / ')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Dual Decision Engine */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 rounded-2xl p-4 sm:p-5 bg-slate-900/70 border border-orange-400/25">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Tv className="w-4 h-4 text-orange-400" />
                  <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                    Option 1 — Watch Directly on Official Platforms
                  </h3>
                </div>
                <a
                  href={imdbLookupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-amber-300 hover:underline"
                >
                  <span>IMDb Page</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Click any platform below to launch or locate <span className="text-slate-200">{anime.title}</span> directly with zero sign-in walls here:
              </p>
              <PlatformPills sources={anime.streamingSources} />
              {anime.trailerUrl && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <a
                    href={anime.trailerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-orange-300 hover:text-orange-200"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Watch Official Trailer on YouTube
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 rounded-2xl p-4 sm:p-5 bg-orange-950/25 border border-orange-400/35 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CalendarPlus className="w-4 h-4 text-orange-400" />
                  <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                    Option 2 — Schedule Genre Slot
                  </h3>
                </div>
                <p className="text-xs text-slate-300 mb-3">
                  Lock this into your personal weekly genre calendar (saved locally, free forever).
                </p>
              </div>

              {!showScheduleBox ? (
                <button
                  type="button"
                  onClick={() => setShowScheduleBox(true)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-orange-500/20 text-orange-200 border border-orange-400/45 hover:bg-orange-500/30 transition"
                >
                  {scheduledToast ? 'Added to Schedule ✓ (Add Another)' : '+ Add to Weekly Schedule'}
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex gap-1 flex-wrap">
                    {WEEK_DAYS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPickedDay(d)}
                        className={`px-2 py-1 rounded text-[11px] font-mono-tech border transition ${
                          pickedDay === d
                            ? 'bg-orange-400 text-slate-950 border-orange-300 font-bold'
                            : 'bg-slate-900/70 text-slate-300 border-white/10'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={pickedSlot}
                      onChange={(e) => setPickedSlot(e.target.value)}
                      className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                    >
                      {DAY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={pickedEps}
                      onChange={(e) => setPickedEps(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 bg-slate-900 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                      title="Episodes per session"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToSchedule(anime, pickedDay, pickedSlot, pickedEps);
                      setShowScheduleBox(false);
                      setScheduledToast(true);
                    }}
                    className="w-full py-2 rounded-xl text-xs font-bold bg-orange-400 text-slate-950 hover:brightness-110 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Confirm {pickedDay} ({pickedEps} ep/session)
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{anime.synopsis}</p>

          {/* Telemetry Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl p-3.5 bg-slate-900/65 border border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-orange-300">
                <Users className="w-3.5 h-3.5" />
                TOTAL VIEWERS
              </div>
              <div className="mt-1 font-display font-bold text-xl text-white">
                {anime.totalViewers.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {anime.completedViewers.toLocaleString()} finished
              </div>
            </div>

            <div className="rounded-2xl p-3.5 bg-slate-900/65 border border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-rose-300">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                BOOM PEAK SCORE
              </div>
              <div className="mt-1 font-display font-bold text-xl text-white">
                {anime.boomPeakScore}/100
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate" title={anime.boomPeakLabel}>
                {anime.boomPeakLabel}
              </div>
            </div>

            <div className="rounded-2xl p-3.5 bg-slate-900/65 border border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-emerald-300">
                <Activity className="w-3.5 h-3.5" />
                WATCHER RETENTION
              </div>
              <div className="mt-1 font-display font-bold text-xl text-white">
                {anime.ux.completionRate}%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Binge Pull: {anime.ux.bingeIndex}/100
              </div>
            </div>

            <div className="rounded-2xl p-3.5 bg-slate-900/65 border border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-amber-300">
                <Award className="w-3.5 h-3.5" />
                PEAK EPISODE
              </div>
              <div className="mt-1 font-display font-bold text-xl text-white">
                {peakEp?.rating ? `${peakEp.rating.toFixed(1)}/10` : `${scoreVal}/10`}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {peakEp ? `Ep #${peakEp.number} • ${peakEp.title}` : 'Series Consensus'}
              </div>
            </div>
          </div>

          {/* User Experience Telemetry Bars */}
          <div className="rounded-2xl p-4 sm:p-5 bg-slate-900/55 border border-white/10 space-y-3">
            <h3 className="font-heading font-bold text-sm text-white">
              Viewer Experience Signature
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {uxBars.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono-tech">
                    <span className="text-slate-300">{b.label}</span>
                    <span className="text-orange-300 font-bold">{b.val}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300"
                      style={{ width: `${b.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Boom Peak Momentum Curve */}
          <div className="rounded-2xl p-4 sm:p-5 bg-slate-900/55 border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-orange-400" />
                <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                  Boom Peak &amp; Viewership Momentum Curve
                </h3>
              </div>
              <span className="text-[11px] font-mono-tech text-orange-300">
                Peak Wave: ~{anime.boomPeakViewers.toLocaleString()} concurrent trackers
              </span>
            </div>

            <div className="w-full overflow-hidden">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-32">
                <defs>
                  <linearGradient id="boomGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.52" />
                    <stop offset="65%" stopColor="#fbbf24" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#07050a" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={areaPts} fill="url(#boomGrad)" />
                <polyline
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePts}
                />
                {curvePts.map((pt, i) => {
                  const cx = Math.round(i * stepX);
                  const cy = Math.round(svgH - (pt.hypeIndex / 100) * (svgH - 24) - 12);
                  return (
                    <circle
                      key={`${pt.label}-${i}`}
                      cx={cx}
                      cy={cy}
                      r="4"
                      fill="#fbbf24"
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </svg>
              <div className="flex justify-between text-[10px] font-mono-tech text-slate-400 px-1">
                {curvePts.map((pt, idx) => (
                  <span key={`${pt.label}-${idx}`}>{pt.label}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Episode-Wise Ranking */}
          <div className="rounded-2xl p-4 sm:p-5 bg-slate-900/55 border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-amber-400" />
                <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                  Episode-Wise Ranking &amp; Score Telemetry
                </h3>
              </div>

              <div className="inline-flex rounded-xl p-1 bg-slate-950/80 border border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => setEpMode('ranked')}
                  className={`px-3 py-1 rounded-lg font-mono-tech transition ${
                    epMode === 'ranked' ? 'bg-orange-500 text-slate-950 font-bold' : 'text-slate-300'
                  }`}
                >
                  Top Ranked
                </button>
                <button
                  type="button"
                  onClick={() => setEpMode('chronological')}
                  className={`px-3 py-1 rounded-lg font-mono-tech transition ${
                    epMode === 'chronological' ? 'bg-orange-500 text-slate-950 font-bold' : 'text-slate-300'
                  }`}
                >
                  Episode Order
                </button>
              </div>
            </div>

            {loadingEpisodes ? (
              <div className="py-8 text-center text-xs font-mono-tech text-orange-300 animate-pulse">
                Loading full episode ranking telemetry...
              </div>
            ) : sortedEpisodes.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Individual episode breakdown is unavailable for this entry, or it is a feature/upcoming title. Overall score: {scoreVal}/10.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {sortedEpisodes.slice(0, 50).map((ep) => {
                  const pct = ep.rating ? Math.max(15, Math.min(100, (ep.rating / 10) * 100)) : 50;
                  return (
                    <div
                      key={`${ep.season ?? 1}-${ep.number}-${ep.title}`}
                      className="rounded-xl p-2.5 bg-slate-950/75 border border-white/8 flex items-center gap-3"
                    >
                      <div className="w-12 shrink-0 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-mono-tech font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                          {ep.rank ? `#${ep.rank}` : `E${ep.number}`}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-100 truncate">
                            Ep {ep.number}: {ep.title}
                          </span>
                          <span className="font-mono-tech font-bold text-orange-300 shrink-0">
                            {ep.rating !== null ? `${ep.rating.toFixed(1)}/10` : 'N/A'}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-500 to-amber-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {similarPicks.length > 0 && (
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-200 mb-3">
                If This Resonated — Recommended by Viewer Experience
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {similarPicks.map((sim) => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectAnime(sim)}
                    className="text-left rounded-xl p-2 bg-slate-900/70 border border-white/10 hover:border-orange-400/55 transition flex items-center gap-2.5"
                  >
                    <img
                      src={sim.coverImage}
                      alt={sim.title}
                      className="w-11 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white line-clamp-2">{sim.title}</div>
                      <div className="text-[10px] font-mono-tech text-amber-300 mt-1">
                        ★ {(sim.imdbRating ?? sim.communityScore).toFixed(1)} •{' '}
                        {sim.isUnderratedGem ? 'GEM' : 'TOP'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
