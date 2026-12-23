import type { AnimeRecord, OraclePreferences } from '../types/anime';

export interface OracleMatch {
  anime: AnimeRecord;
  matchScore: number; // 0-100
  reasons: string[];
  experienceSummary: string;
}

const MOOD_GENRES: Record<OraclePreferences['mood'], string[]> = {
  'mind-bending': ['Psychological', 'Sci-Fi', 'Mystery', 'Thriller'],
  adrenaline: ['Action', 'Sports', 'Fantasy', 'Sci-Fi'],
  emotional: ['Drama', 'Romance', 'Slice of Life'],
  'chill-cozy': ['Slice of Life', 'Comedy', 'Adventure', 'Mystery'],
  'dark-paradox': ['Psychological', 'Horror', 'Thriller', 'Mystery', 'Drama'],
  'epic-journey': ['Adventure', 'Fantasy', 'Action', 'Drama'],
};

function fitsLength(episodes: number | null, pref: OraclePreferences['lengthPref']): boolean {
  if (pref === 'any' || !episodes) return true;
  if (pref === 'short-binge') return episodes <= 16;
  if (pref === 'mid-series') return episodes > 16 && episodes <= 45;
  return episodes > 45;
}

export function recommendFromExperience(
  catalog: AnimeRecord[],
  prefs: OraclePreferences,
  limit = 6
): OracleMatch[] {
  const moodGenres = MOOD_GENRES[prefs.mood];
  const scored: OracleMatch[] = [];

  for (const anime of catalog) {
    const scoreVal = anime.imdbRating ?? anime.communityScore;
    if (scoreVal < prefs.minRating) continue;

    if (prefs.underratedMode === 'gems-only' && !anime.isUnderratedGem && anime.ux.underratedIndex < 62) {
      continue;
    }
    if (prefs.underratedMode === 'mainstream-titans' && anime.totalViewers < 250_000) {
      continue;
    }
    if (!fitsLength(anime.episodes, prefs.lengthPref)) continue;

    if (
      prefs.platformFilter !== 'Any' &&
      !anime.streamingSources.some((s) => s.platform === prefs.platformFilter)
    ) {
      continue;
    }

    let match = 0;
    const reasons: string[] = [];

    // 1. Rating quality weight
    match += Math.min(30, (scoreVal - 6.5) * 11);

    // 2. Mood alignment
    const moodHits = anime.genres.filter((g) => moodGenres.includes(g));
    if (moodHits.length > 0) {
      match += moodHits.length * 10;
      reasons.push(`Matches ${prefs.mood.replace('-', ' ')} tone (${moodHits.slice(0, 2).join(', ')})`);
    }

    // 3. Explicit genre overlap
    if (prefs.genres.length > 0) {
      const genreHits = anime.genres.filter((g) => prefs.genres.includes(g));
      if (genreHits.length === 0) continue;
      match += genreHits.length * 14;
      reasons.push(`Genre sync: ${genreHits.join(' + ')}`);
    }

    // 4. User-experience telemetry (completion rate + binge index + rewatch appeal)
    const uxComposite =
      anime.ux.completionRate * 0.4 +
      anime.ux.bingeIndex * 0.35 +
      anime.ux.rewatchAppeal * 0.25;
    match += uxComposite * 0.22;

    if (anime.ux.completionRate >= 82) {
      reasons.push(`${anime.ux.completionRate}% watcher completion retention`);
    }

    // 5. Viewership & boom peak or underrated gem boost
    if (prefs.underratedMode === 'gems-only') {
      match += anime.ux.underratedIndex * 0.28;
      reasons.push(`Underrated Paradox Gem (${anime.ux.underratedIndex}% hidden quality index)`);
    } else if (anime.totalViewers >= 300_000) {
      match += Math.min(12, Math.log10(anime.totalViewers) * 1.9);
      reasons.push(`${(anime.totalViewers / 1000).toFixed(0)}K+ tracked viewers`);
    }

    if (anime.boomPeakScore >= 85) {
      reasons.push(`Peak Boom velocity ${anime.boomPeakScore}/100`);
    }

    const normalized = Math.max(58, Math.min(99, Math.round(match)));
    const experienceSummary = `${anime.ux.completionRate}% finish rate • ${anime.ux.bingeIndex}/100 binge pull • ${
      anime.isUnderratedGem ? 'High-Conviction Cult Gem' : 'Verified Crowd Titan'
    }`;

    scored.push({
      anime,
      matchScore: normalized,
      reasons: reasons.slice(0, 3),
      experienceSummary,
    });
  }

  // Relax constraint gracefully if strict combo yielded < 3 matches
  if (scored.length === 0 && prefs.genres.length > 0) {
    return recommendFromExperience(catalog, { ...prefs, genres: [], lengthPref: 'any' }, limit);
  }

  return scored
    .sort((a, b) => b.matchScore - a.matchScore || (b.anime.imdbRating ?? 0) - (a.anime.imdbRating ?? 0))
    .slice(0, limit);
}

export function findSimilarByExperience(target: AnimeRecord, catalog: AnimeRecord[], limit = 4): AnimeRecord[] {
  return catalog
    .filter((candidate) => candidate.id !== target.id)
    .map((candidate) => {
      const sharedGenres = candidate.genres.filter((g) => target.genres.includes(g)).length;
      const sharedTags = candidate.vibeTags.filter((t) => target.vibeTags.includes(t)).length;
      const uxDistance =
        Math.abs(candidate.ux.complexity - target.ux.complexity) +
        Math.abs(candidate.ux.emotionalImpact - target.ux.emotionalImpact);
      const score = sharedGenres * 20 + sharedTags * 16 - uxDistance * 0.25 + (candidate.imdbRating ?? 7.5) * 3;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.candidate);
}
