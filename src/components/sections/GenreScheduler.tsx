import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useState } from 'react';
import {
  DAY_SLOTS,
  WEEK_DAYS,
  buildAutoGenreSchedule,
  exportScheduleAsICS,
} from '../../services/scheduler';
import type { AnimeRecord, ScheduleEntry, WeekDay } from '../../types/anime';

const SCHEDULER_GENRES = [
  'Action',
  'Psychological',
  'Sci-Fi',
  'Mystery',
  'Drama',
  'Fantasy',
  'Sports',
  'Slice of Life',
  'Comedy',
];

interface GenreSchedulerProps {
  catalog: AnimeRecord[];
  schedule: ScheduleEntry[];
  onReplaceSchedule: (entries: ScheduleEntry[]) => void;
  onAddManualEntry: (anime: AnimeRecord, day: WeekDay, slot: string, eps: number) => void;
  onUpdateEntry: (id: string, patch: Partial<ScheduleEntry>) => void;
  onRemoveEntry: (id: string) => void;
  onInspectById: (animeId: number) => void;
}

export function GenreScheduler({
  catalog,
  schedule,
  onReplaceSchedule,
  onAddManualEntry,
  onUpdateEntry,
  onRemoveEntry,
  onInspectById,
}: GenreSchedulerProps) {
  const [selectedGenres, setSelectedGenres] = useState<string[]>([
    'Action',
    'Psychological',
    'Sci-Fi',
    'Mystery',
  ]);
  const [epsPerSession, setEpsPerSession] = useState(2);
  const [preferUnderrated, setPreferUnderrated] = useState(false);

  // Manual quick-add bar
  const [manualAnimeId, setManualAnimeId] = useState<number>(catalog[0]?.id ?? 0);
  const [manualDay, setManualDay] = useState<WeekDay>('Fri');

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleAutoBuild = () => {
    const generated = buildAutoGenreSchedule(catalog, selectedGenres, epsPerSession, preferUnderrated);
    onReplaceSchedule(generated);
  };

  const handleExportICS = () => {
    const content = exportScheduleAsICS(schedule);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'animepulse-genre-schedule.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalWeeklyEpisodes = schedule.reduce((sum, item) => sum + item.episodesPerSession, 0);
  const totalWeeklyHours = ((totalWeeklyEpisodes * 24) / 60).toFixed(1);

  return (
    <section className="space-y-6 animate-pulse-enter">
      <div className="glass-panel-bright rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-orange-300 mb-1">
              <Calendar className="w-4 h-4 text-orange-400" />
              <span>LOCAL STORAGE SYNC • ZERO SIGN-IN • EXPORTABLE TO CALENDAR</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Genre-Wise Anime Watch Scheduler
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Organize your week by genre mood — generate a balanced 7-day lineup, reassign days anytime, track episode progress, or jump straight to stream.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {schedule.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportICS}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-mono-tech font-semibold bg-orange-500/20 text-orange-200 border border-orange-400/40 hover:bg-orange-500/30 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .ICS
                </button>
                <button
                  type="button"
                  onClick={() => onReplaceSchedule([])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-mono-tech text-rose-300 border border-rose-400/30 hover:bg-rose-500/15 transition"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>

        {/* Auto-Build Genre Mixer */}
        <div className="rounded-2xl p-4 bg-slate-950/70 border border-orange-500/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono-tech text-orange-300 uppercase">
              Pick Genres For Your Weekly Rotation:
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200">
                <span>Eps/day:</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={epsPerSession}
                  onChange={(e) => setEpsPerSession(Math.max(1, Number(e.target.value) || 1))}
                  className="w-14 px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-center font-mono-tech text-xs"
                />
              </label>

              <button
                type="button"
                onClick={() => setPreferUnderrated((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono-tech border transition ${
                  preferUnderrated
                    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                    : 'bg-slate-900 text-slate-300 border-white/15'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Prioritize Underrated Gems
              </button>

              <button
                type="button"
                onClick={handleAutoBuild}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500 text-slate-950 hover:brightness-110 transition shadow-lg shadow-orange-500/25"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Build 7-Day Genre Schedule
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SCHEDULER_GENRES.map((genre) => {
              const active = selectedGenres.includes(genre);
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  className={`px-3 py-1 rounded-full text-xs border transition ${
                    active
                      ? 'bg-orange-400 text-slate-950 border-orange-300 font-bold'
                      : 'bg-slate-900 text-slate-300 border-white/10 hover:border-orange-400/45'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Manual Quick-Add Bar */}
        <div className="rounded-2xl p-3.5 bg-slate-950/60 border border-white/10 flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-mono-tech text-amber-300 inline-flex items-center gap-1">
            <CalendarPlus className="w-3.5 h-3.5" />
            QUICK ADD ANIME:
          </span>
          <select
            value={manualAnimeId}
            onChange={(e) => setManualAnimeId(Number(e.target.value))}
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
            aria-label="Choose anime to schedule"
          >
            {catalog.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} ({a.genres[0] ?? 'Anime'} • ★ {(a.imdbRating ?? a.communityScore).toFixed(1)})
              </option>
            ))}
          </select>
          <select
            value={manualDay}
            onChange={(e) => setManualDay(e.target.value as WeekDay)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white font-mono-tech"
            aria-label="Choose weekday"
          >
            {WEEK_DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const found = catalog.find((c) => c.id === manualAnimeId);
              if (found) onAddManualEntry(found, manualDay, DAY_SLOTS[2], epsPerSession);
            }}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-orange-500 text-slate-950 hover:brightness-110 transition"
          >
            + Add to {manualDay}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tech text-slate-300">
          <span>
            Scheduled Series: <strong className="text-white">{schedule.length}</strong>
          </span>
          <span>
            Weekly Target: <strong className="text-orange-300">{totalWeeklyEpisodes} eps</strong> (~{totalWeeklyHours} hrs/week)
          </span>
        </div>
      </div>

      {schedule.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
          <p className="text-base font-heading text-slate-200">
            Your Genre Schedule Grid is empty. Click <strong className="text-orange-300">Build 7-Day Genre Schedule</strong> above or press <strong className="text-amber-300">+ PLAN</strong> on any anime card!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {WEEK_DAYS.map((day: WeekDay) => {
            const dayItems = schedule.filter((s) => s.day === day);
            return (
              <div
                key={day}
                className="glass-panel rounded-2xl p-3 flex flex-col gap-3 min-h-[250px]"
              >
                <div className="flex items-center justify-between border-b border-orange-500/20 pb-2">
                  <span className="font-display font-bold text-sm text-orange-300">{day}</span>
                  <span className="text-[10px] font-mono-tech text-slate-400">
                    {dayItems.length} {dayItems.length === 1 ? 'slot' : 'slots'}
                  </span>
                </div>

                {dayItems.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-[11px] font-mono-tech text-slate-500 text-center px-2">
                    Rest / Flex Day
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {dayItems.map((entry) => {
                      const pct = Math.min(
                        100,
                        Math.round((entry.watchedEpisodes / Math.max(1, entry.totalEpisodes)) * 100)
                      );
                      const firstStream = entry.streamingSources[0];
                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl p-2.5 bg-slate-950/85 border border-white/10 space-y-2"
                        >
                          <div className="flex items-start gap-2">
                            <img
                              src={entry.coverImage}
                              alt={entry.title}
                              onClick={() => onInspectById(entry.animeId)}
                              className="w-11 h-16 rounded-lg object-cover cursor-pointer shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-mono-tech font-bold bg-orange-500/20 text-orange-200 border border-orange-400/35">
                                {entry.primaryGenre}
                              </span>
                              <h4
                                onClick={() => onInspectById(entry.animeId)}
                                className="text-xs font-semibold text-white line-clamp-2 mt-1 cursor-pointer hover:text-orange-300"
                              >
                                {entry.title}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1 text-[10px] font-mono-tech text-slate-400">
                            <span className="truncate">{entry.episodesPerSession} ep/session</span>
                            <select
                              value={entry.day}
                              onChange={(e) =>
                                onUpdateEntry(entry.id, { day: e.target.value as WeekDay })
                              }
                              aria-label={`Move ${entry.title} to another day`}
                              className="bg-slate-900 border border-white/10 rounded px-1 py-0.5 text-[10px] text-orange-200"
                            >
                              {WEEK_DAYS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <div className="flex justify-between text-[10px] font-mono-tech text-slate-300 mb-1">
                              <span>
                                Ep {entry.watchedEpisodes}/{entry.totalEpisodes}
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-orange-500 to-amber-300 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateEntry(entry.id, {
                                  watchedEpisodes: Math.min(
                                    entry.totalEpisodes,
                                    entry.watchedEpisodes + 1
                                  ),
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-mono-tech bg-orange-500/20 text-orange-200 hover:bg-orange-500/30"
                            >
                              {entry.watchedEpisodes >= entry.totalEpisodes ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" /> Done
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" /> 1 Ep
                                </>
                              )}
                            </button>

                            <div className="flex items-center gap-1">
                              {firstStream && (
                                <a
                                  href={firstStream.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Watch on ${firstStream.platform}`}
                                  className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveEntry(entry.id)}
                                title="Remove from schedule"
                                className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/25"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
