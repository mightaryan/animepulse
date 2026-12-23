import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  Clock,
  Flame,
  Play,
  Sparkles,
  Star,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchUniversalAnimePage } from '../../services/animeApi';
import type { AnimeRecord, NewsItem } from '../../types/anime';

interface NewsReaderModalProps {
  post: NewsItem | null;
  allPosts: NewsItem[];
  catalog: AnimeRecord[];
  onClose: () => void;
  onSelectPost: (post: NewsItem) => void;
  onInspectAnime: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
}

export function NewsReaderModal({
  post,
  allPosts,
  catalog,
  onClose,
  onSelectPost,
  onInspectAnime,
  onQuickSchedule,
}: NewsReaderModalProps) {
  if (!post) return null;
  return (
    <NewsReaderDialog
      key={post.id}
      post={post}
      allPosts={allPosts}
      catalog={catalog}
      onClose={onClose}
      onSelectPost={onSelectPost}
      onInspectAnime={onInspectAnime}
      onQuickSchedule={onQuickSchedule}
    />
  );
}

interface NewsReaderDialogProps {
  post: NewsItem;
  allPosts: NewsItem[];
  catalog: AnimeRecord[];
  onClose: () => void;
  onSelectPost: (post: NewsItem) => void;
  onInspectAnime: (anime: AnimeRecord) => void;
  onQuickSchedule: (anime: AnimeRecord) => void;
}

function NewsReaderDialog({
  post,
  allPosts,
  catalog,
  onClose,
  onSelectPost,
  onInspectAnime,
  onQuickSchedule,
}: NewsReaderDialogProps) {
  const localMatch = post.relatedAnimeId
    ? catalog.find((a) => a.id === post.relatedAnimeId) ?? null
    : null;

  const [relatedAnime, setRelatedAnime] = useState<AnimeRecord | null>(localMatch);
  const [loadingRelated, setLoadingRelated] = useState(
    !localMatch && Boolean(post.relatedAnimeTitle || post.title)
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (localMatch) return;
    const rawSearch =
      post.relatedAnimeTitle ||
      post.title
        .replace(/\b(TV Anime|Anime|Season \d+|Film|Movie|Video|Trailer|Visual|Teaser|Reveals|Gets|Announced|New)\b.*/i, '')
        .replace(/['"‘’“”]/g, '')
        .trim();

    if (!rawSearch || rawSearch.length < 3) {
      return;
    }

    let cancelled = false;
    fetchUniversalAnimePage({ search: rawSearch.slice(0, 40), perPage: 1, sort: 'POPULARITY_DESC' })
      .then((res) => {
        if (!cancelled && res.items[0]) {
          setRelatedAnime(res.items[0]);
        }
      })
      .catch(() => {
        // Keep article clean without related card if search doesn't match
      })
      .finally(() => {
        if (!cancelled) setLoadingRelated(false);
      });

    return () => {
      cancelled = true;
    };
  }, [localMatch, post.relatedAnimeTitle, post.title]);

  const rawBody = post.fullContent || post.summary;
  const paragraphs = rawBody
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Split long single-paragraph RSS bodies cleanly into 2-sentence blocks for readability
  const formattedParagraphs =
    paragraphs.length > 1
      ? paragraphs
      : (rawBody.match(/[^.!?]+[.!?]+(?:\s|$)/g) ?? [rawBody]).reduce<string[]>(
          (acc, sentence, idx) => {
            const groupIdx = Math.floor(idx / 2);
            acc[groupIdx] = `${acc[groupIdx] ? `${acc[groupIdx]} ` : ''}${sentence.trim()}`;
            return acc;
          },
          []
        );

  const upNext = allPosts.filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/82 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
    >
      <article
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl glass-panel-bright text-slate-100 shadow-[0_0_90px_rgba(249,115,22,0.28)] animate-modal-pop"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post reader"
          className="sticky top-4 float-right mr-4 mt-4 z-30 p-2.5 rounded-full bg-slate-900/90 border border-white/15 text-slate-200 hover:text-white hover:border-orange-400 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Hero Key Visual */}
        <div className="relative h-56 sm:h-72 w-full overflow-hidden rounded-t-3xl bg-slate-950">
          <img
            src={post.imageUrl}
            alt={post.title}
            onError={(e) => {
              e.currentTarget.src =
                'https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587-ivXNJ23SM1xB.jpg';
            }}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b080d] via-[#0b080d]/55 to-transparent" />
          <div className="absolute bottom-4 left-5 right-14 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tech">
              <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-slate-950 font-bold">
                {post.seasonTag}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-black/75 text-amber-300 border border-amber-400/40">
                {post.category.toUpperCase()}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-orange-200">
                {post.highlightBadge}
              </span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-3xl text-white leading-tight">
              {post.title}
            </h2>
          </div>
        </div>

        {/* Article Metadata & Body */}
        <div className="p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10 text-xs font-mono-tech text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-orange-300">
                <BookOpen className="w-3.5 h-3.5" />
                {post.sourceLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-amber-400" />
                {post.author || post.sourceLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {post.dateLabel}
              </span>
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-slate-300"
                  >
                    <Tag className="w-2.5 h-2.5 text-orange-400" />
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Full In-App Post Content */}
          <div className="space-y-4 text-sm sm:text-base text-slate-200 leading-relaxed">
            {formattedParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {/* Embedded Series Intelligence Card inside AnimePulse */}
          {loadingRelated ? (
            <div className="rounded-2xl p-4 bg-slate-900/70 border border-orange-500/20 text-xs font-mono-tech text-orange-300 animate-pulse">
              Loading series telemetry &amp; streaming links inside AnimePulse...
            </div>
          ) : relatedAnime ? (
            <div className="rounded-2xl p-4 sm:p-5 bg-slate-950/80 border border-orange-500/30 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs font-mono-tech text-orange-300">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  SERIES TELEMETRY IN ANIMEPULSE
                </span>
                <span>{relatedAnime.studio}</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <img
                  src={relatedAnime.coverImage}
                  alt={relatedAnime.title}
                  className="w-24 h-36 rounded-xl object-cover border border-orange-400/40 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold text-lg text-white">
                      {relatedAnime.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-tech font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40 inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {(relatedAnime.imdbRating ?? relatedAnime.communityScore).toFixed(1)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-tech bg-orange-500/15 text-orange-200 inline-flex items-center gap-1">
                      <Flame className="w-3 h-3 text-orange-400" />
                      Peak {relatedAnime.boomPeakScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-3">{relatedAnime.synopsis}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectAnime(relatedAnime);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 hover:brightness-110 transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Open Episodes, Ratings &amp; Streams
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickSchedule(relatedAnime)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 transition"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      + Schedule
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Continue Reading Inside AnimePulse */}
          {upNext.length > 0 && (
            <div className="pt-2 space-y-3">
              <h3 className="font-heading font-bold text-sm text-slate-200">
                Continue Reading Inside AnimePulse
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {upNext.map((nextPost) => (
                  <button
                    key={nextPost.id}
                    type="button"
                    onClick={() => onSelectPost(nextPost)}
                    className="text-left rounded-2xl overflow-hidden bg-slate-950/75 border border-white/10 hover:border-orange-400/50 transition group"
                  >
                    <div className="h-24 w-full overflow-hidden bg-slate-900">
                      <img
                        src={nextPost.imageUrl}
                        alt={nextPost.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="text-[10px] font-mono-tech text-orange-300">
                        {nextPost.sourceLabel}
                      </div>
                      <div className="text-xs font-semibold text-white line-clamp-2 group-hover:text-orange-300">
                        {nextPost.title}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[10px] font-mono-tech text-amber-300 pt-0.5">
                        <span>Read Post</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
