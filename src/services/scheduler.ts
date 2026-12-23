import type { AnimeRecord, ScheduleEntry, WeekDay } from '../types/anime';

export const WEEK_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DAY_SLOTS = [
  'Morning Pulse • 08:30',
  'Evening Reset • 19:00',
  'Night Shift • 21:30',
  'Midnight Paradox • 23:30',
] as const;

const STORAGE_KEY = 'paradox_anime_schedule_v1';

export function loadSchedule(): ScheduleEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSchedule(entries: ScheduleEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createScheduleEntry(
  anime: AnimeRecord,
  day: WeekDay,
  slotLabel: string = DAY_SLOTS[2],
  episodesPerSession = 2
): ScheduleEntry {
  return {
    id: `${anime.id}-${day}-${Date.now()}`,
    animeId: anime.id,
    title: anime.title,
    coverImage: anime.coverImage,
    primaryGenre: anime.genres[0] ?? 'Anime',
    genres: anime.genres,
    day,
    slotLabel,
    episodesPerSession,
    watchedEpisodes: 0,
    totalEpisodes: anime.episodes ?? 12,
    imdbOrScore: anime.imdbRating ?? anime.communityScore,
    ratingSource: anime.ratingSource,
    streamingSources: anime.streamingSources,
    addedAt: Date.now(),
  };
}

export function buildAutoGenreSchedule(
  catalog: AnimeRecord[],
  selectedGenres: string[],
  episodesPerSession = 2,
  preferUnderrated = false
): ScheduleEntry[] {
  const genresToUse =
    selectedGenres.length > 0
      ? selectedGenres
      : ['Action', 'Psychological', 'Sci-Fi', 'Mystery', 'Drama', 'Fantasy', 'Sports'];

  const usedIds = new Set<number>();
  const generated: ScheduleEntry[] = [];

  WEEK_DAYS.forEach((day, index) => {
    const genre = genresToUse[index % genresToUse.length];
    const candidates = catalog
      .filter((a) => !usedIds.has(a.id) && a.genres.includes(genre))
      .sort((a, b) => {
        const scoreA = (a.imdbRating ?? a.communityScore) + (preferUnderrated && a.isUnderratedGem ? 0.6 : 0);
        const scoreB = (b.imdbRating ?? b.communityScore) + (preferUnderrated && b.isUnderratedGem ? 0.6 : 0);
        return scoreB - scoreA;
      });

    const pick = candidates[0] ?? catalog.find((a) => !usedIds.has(a.id));
    if (pick) {
      usedIds.add(pick.id);
      const slot = index >= 4 ? DAY_SLOTS[3] : DAY_SLOTS[2];
      generated.push(createScheduleEntry(pick, day, slot, episodesPerSession));
    }
  });

  return generated;
}

export function exportScheduleAsICS(entries: ScheduleEntry[]): string {
  const dayOffsets: Record<WeekDay, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 0,
  };

  const now = new Date();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PARADOX ANIME//Genre Watch Scheduler//EN',
  ];

  entries.forEach((entry, idx) => {
    const d = new Date(now);
    const diff = (dayOffsets[entry.day] - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const stream = entry.streamingSources[0]?.platform ?? 'Crunchyroll';

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:paradox-${entry.animeId}-${idx}@paradoxanime.local`);
    lines.push(`DTSTART;VALUE=DATE:${y}${m}${dayNum}`);
    lines.push(`SUMMARY:[${entry.primaryGenre}] Watch ${entry.title} (${entry.episodesPerSession} eps)`);
    lines.push(
      `DESCRIPTION:PARADOX // ANIME Schedule | Rating: ${entry.imdbOrScore}/10 (${entry.ratingSource}) | Stream on ${stream}`
    );
    lines.push('RRULE:FREQ=WEEKLY');
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
