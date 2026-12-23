import { describe, expect, it } from 'vitest';
import { CURATED_ANIME_CATALOG, loadCuratedEpisodes } from '../data/catalog';
import { ANIME_NEWS_FEED } from '../data/curatedEnrichments';
import { recommendFromExperience } from './recommender';
import { buildAutoGenreSchedule, exportScheduleAsICS } from './scheduler';
import { normalizeExternalLinksToSources } from './streamingLocator';

describe('AnimePulse Core Systems', () => {
  it('loads all 59 curated anime records with valid IMDb scores, viewership, boom curves, and posters', () => {
    expect(CURATED_ANIME_CATALOG.length).toBe(59);
    const underrated = CURATED_ANIME_CATALOG.filter((a) => a.isUnderratedGem);
    expect(underrated.length).toBeGreaterThanOrEqual(20);

    for (const item of CURATED_ANIME_CATALOG) {
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.coverImage).toMatch(/^https?:\/\//);
      expect(item.imdbRating).not.toBeNull();
      expect(item.imdbRating!).toBeGreaterThanOrEqual(7.5);
      expect(item.totalViewers).toBeGreaterThan(0);
      expect(item.boomCurve.length).toBeGreaterThanOrEqual(3);
      expect(item.streamingSources.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('provides verified images and links for all curated news dispatches', () => {
    expect(ANIME_NEWS_FEED.length).toBeGreaterThanOrEqual(6);
    for (const n of ANIME_NEWS_FEED) {
      expect(n.imageUrl).toMatch(/^https?:\/\//);
      expect(n.title.length).toBeGreaterThan(10);
      expect(n.platforms.length).toBeGreaterThan(0);
    }
  });

  it('lazily loads full archived episode rankings when requested', async () => {
    const aot = CURATED_ANIME_CATALOG.find((a) => a.title.includes('Attack on Titan'));
    expect(aot).toBeDefined();
    const eps = await loadCuratedEpisodes(aot!.id);
    expect(eps.length).toBeGreaterThan(20);
    expect(eps.some((e) => e.rank === 1)).toBe(true);
  });

  it('normalizes streaming links and includes JioHotstar, Crunchyroll, Netflix, and Prime Video', () => {
    const sources = normalizeExternalLinksToSources(
      'Demon Slayer',
      [{ site: 'Crunchyroll', url: 'https://www.crunchyroll.com/demon-slayer' }],
      ['Crunchyroll', 'Netflix', 'JioHotstar']
    );
    expect(sources.map((s) => s.platform)).toEqual(['Crunchyroll', 'Netflix', 'JioHotstar']);
    expect(sources[0].verifiedDirect).toBe(true);
    expect(sources[2].url).toContain('hotstar.com');
  });

  it('recommends underrated gems accurately in AnimePulse Oracle', () => {
    const matches = recommendFromExperience(CURATED_ANIME_CATALOG, {
      mood: 'mind-bending',
      genres: ['Mystery'],
      underratedMode: 'gems-only',
      lengthPref: 'short-binge',
      minRating: 7.8,
      platformFilter: 'Any',
    });
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(m.anime.isUnderratedGem || m.anime.ux.underratedIndex >= 62).toBe(true);
      expect(m.matchScore).toBeGreaterThanOrEqual(58);
      expect(m.reasons.length).toBeGreaterThan(0);
    }
  });

  it('builds a 7-day genre schedule and exports valid ICS calendar', () => {
    const schedule = buildAutoGenreSchedule(
      CURATED_ANIME_CATALOG,
      ['Action', 'Psychological', 'Sci-Fi'],
      2,
      true
    );
    expect(schedule.length).toBe(7);
    const ics = exportScheduleAsICS(schedule);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('END:VCALENDAR');
  });
});
