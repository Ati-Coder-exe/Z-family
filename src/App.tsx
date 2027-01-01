import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film, Play, Plus, Search, X } from 'lucide-react';
import type { Episode } from './types';
import {
  deleteEpisode,
  getAllEpisodes,
  revokeEpisodeUrls,
  saveEpisode,
} from './lib/videoStore';
import { AddVideoModal } from './components/AddVideoModal';
import { EpisodeCard } from './components/EpisodeCard';
import { VideoPlayerModal } from './components/VideoPlayerModal';

const HERO_IMAGE_PATH = '/src/assets/images/z_family_lavender_hero_1798808022516.jpg';

export default function App() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeEpisodeId, setActiveEpisodeId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const episodesRef = useRef<Episode[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const refreshEpisodes = useCallback(async () => {
    try {
      const next = await getAllEpisodes();
      const previous = episodesRef.current;
      episodesRef.current = next;
      setEpisodes(next);
      setLoadError(null);
      if (previous.length > 0) {
        revokeEpisodeUrls(previous);
      }
      return next;
    } catch {
      setLoadError('Oops! We could not open your saved videos right now.');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshEpisodes();
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (episodesRef.current.length > 0) {
        revokeEpisodeUrls(episodesRef.current);
      }
    };
  }, [refreshEpisodes]);

  const activeEpisode = useMemo(
    () => episodes.find((ep) => ep.id === activeEpisodeId) ?? null,
    [episodes, activeEpisodeId]
  );

  const filteredEpisodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return episodes;
    return episodes.filter((ep) => {
      const episodeLabel = `episode ${ep.episodeNumber}`;
      return (
        ep.title.toLowerCase().includes(query) ||
        ep.description.toLowerCase().includes(query) ||
        episodeLabel.includes(query) ||
        String(ep.episodeNumber) === query
      );
    });
  }, [episodes, searchQuery]);

  const nextEpisodeNumber = episodes.length + 1;

  const handleSaveVideo = async (input: {
    title: string;
    description: string;
    file: File;
  }) => {
    const savedNumber = episodes.length + 1;
    await saveEpisode(input);
    await refreshEpisodes();
    setSearchQuery('');
    showToast(`Yay! Episode ${savedNumber} is saved.`);
  };

  const handleDeleteVideo = async (id: string) => {
    const deletingIndex = episodes.findIndex((ep) => ep.id === id);
    await deleteEpisode(id);
    const updated = await refreshEpisodes();
    if (activeEpisodeId === id) {
      if (updated.length === 0) {
        setActiveEpisodeId(null);
      } else {
        const nextIndex = Math.min(Math.max(0, deletingIndex), updated.length - 1);
        setActiveEpisodeId(updated[nextIndex].id);
      }
    }
    showToast('Your video was removed.');
  };

  const focusSearch = () => {
    const section = document.getElementById('episodes');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 250);
  };

  return (
    <div className="min-h-screen bg-lavender-canvas text-lavender-ink">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-lavender-border/80 bg-lavender-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-5 py-4 sm:px-8">
          <a
            href="#top"
            className="font-display text-2xl font-bold tracking-tight text-lavender-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lavender-accent"
          >
            Z Family
          </a>

          <nav
            aria-label="Main menu"
            className="hidden items-center gap-7 text-sm font-medium text-lavender-muted md:flex"
          >
            <a
              href="#episodes"
              className="transition-colors hover:text-lavender-accent whitespace-nowrap shrink-0"
            >
              Watch
            </a>
            <button
              type="button"
              onClick={focusSearch}
              className="transition-colors hover:text-lavender-accent whitespace-nowrap shrink-0"
            >
              Find
            </button>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-lavender-accent whitespace-nowrap shrink-0"
            >
              How it works
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lavender-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Video
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-10 sm:px-8 sm:pt-14">
          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-lavender-accent">
                Only for you · Safe on this device
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.35rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-lavender-ink">
                Your cozy place for videos.
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-lavender-muted">
                Put your own videos here and watch them anytime. Nobody else can see them.
                Every new video gets its own episode number all by itself!
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-lavender-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Add Episode {nextEpisodeNumber}
                </button>

                {episodes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveEpisodeId(episodes[0].id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-lavender-border bg-lavender-surface px-5 py-3 text-sm font-semibold text-lavender-ink transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current text-lavender-accent" />
                    Watch Episode 1
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="h-full min-h-[240px] overflow-hidden rounded-2xl border border-lavender-border bg-lavender-soft">
                {!heroImageFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="A cozy lavender room with a small projector playing a family video"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-[#ede6fb] via-[#dfd2f7] to-[#cfc0f0] p-8 text-center">
                    <Film className="h-12 w-12 text-lavender-accent" />
                    <p className="mt-3 font-display text-2xl font-bold text-lavender-ink">
                      Z Family Theater
                    </p>
                    <p className="mt-1 text-sm text-lavender-muted">
                      All your favorite episodes in one soft lavender home.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width quiet info strip below the split */}
          <div className="mt-8 grid gap-4 border-y border-lavender-border py-4 text-sm sm:grid-cols-3 sm:gap-8">
            <div className="flex items-baseline justify-between sm:block">
              <span className="text-lavender-muted">Videos saved</span>
              <p className="font-display text-xl font-bold text-lavender-ink tabular-nums sm:mt-0.5">
                {episodes.length} {episodes.length === 1 ? 'episode' : 'episodes'}
              </p>
            </div>
            <div className="flex items-baseline justify-between sm:block">
              <span className="text-lavender-muted">Next number</span>
              <p className="font-display text-xl font-bold text-lavender-ink tabular-nums sm:mt-0.5">
                Episode {nextEpisodeNumber}
              </p>
            </div>
            <div className="flex items-baseline justify-between sm:block">
              <span className="text-lavender-muted">Auto next video</span>
              <p className="font-display text-xl font-bold text-lavender-ink tabular-nums sm:mt-0.5">
                5 seconds
              </p>
            </div>
          </div>
        </section>

        {/* Search & Episodes Section */}
        <section id="episodes" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-lavender-ink">
                Your episodes
              </h2>
              <p className="mt-1 text-sm text-lavender-muted">
                Click any video to watch it. Search by name, words, or episode number.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="video-search" className="sr-only">
                Search for a video
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender-subtle"
              />
              <input
                ref={searchInputRef}
                id="video-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for a video..."
                className="w-full rounded-xl border border-lavender-border bg-lavender-surface py-3 pl-11 pr-10 text-sm text-lavender-ink placeholder:text-lavender-subtle transition-colors focus:border-lavender-accent focus:outline-none focus:ring-2 focus:ring-lavender-accent/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-lavender-subtle transition-colors hover:bg-lavender-soft hover:text-lavender-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {searchQuery.trim() && episodes.length > 0 && (
            <p className="mt-4 text-sm text-lavender-muted tabular-nums">
              Found {filteredEpisodes.length}{' '}
              {filteredEpisodes.length === 1 ? 'video' : 'videos'} for &ldquo;
              {searchQuery.trim()}&rdquo;
            </p>
          )}

          {loadError && (
            <div className="mt-8 rounded-2xl border border-[#ebc2d1] bg-[#fce8f0] p-6 text-center">
              <p className="text-sm font-medium text-[#8b1e49]">{loadError}</p>
              <button
                type="button"
                onClick={() => void refreshEpisodes()}
                className="mt-3 rounded-xl bg-lavender-accent px-4 py-2 text-sm font-semibold text-white hover:bg-lavender-accent-hover"
              >
                Try again
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-2xl border border-lavender-border bg-lavender-surface"
                >
                  <div className="aspect-video animate-pulse bg-lavender-soft" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-28 animate-pulse rounded bg-lavender-soft" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-lavender-soft" />
                    <div className="h-4 w-full animate-pulse rounded bg-lavender-soft" />
                  </div>
                </div>
              ))}
            </div>
          ) : episodes.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-lavender-border bg-lavender-surface px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender-soft text-lavender-accent">
                <Film className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-lavender-ink">
                No videos yet!
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-lavender-muted">
                Tap the button below to add your very first video. You just need a name,
                a short note about it, and your video file. We will name it Episode 1 for you!
              </p>
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-lavender-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                Add Episode 1
              </button>
            </div>
          ) : filteredEpisodes.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-lavender-border bg-lavender-surface px-6 py-14 text-center">
              <h3 className="font-display text-xl font-bold text-lavender-ink">
                We did not find that video.
              </h3>
              <p className="mt-1.5 text-sm text-lavender-muted">
                Try typing a different word or show all your videos again.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-5 rounded-xl bg-lavender-soft px-5 py-2.5 text-sm font-semibold text-lavender-accent transition-colors hover:bg-lavender-mist whitespace-nowrap shrink-0"
              >
                Show all videos
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEpisodes.map((episode) => (
                <EpisodeCard
                  key={episode.id}
                  episode={episode}
                  onPlay={(ep) => setActiveEpisodeId(ep.id)}
                  onDelete={(id) => void handleDeleteVideo(id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Simple How It Works Section */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-16 pt-8 sm:px-8"
        >
          <div className="border-t border-lavender-border pt-10">
            <h2 className="font-display text-2xl font-bold tracking-tight text-lavender-ink">
              How it works
            </h2>
            <div className="mt-6 grid gap-8 md:grid-cols-3">
              <div>
                <h3 className="font-display text-lg font-bold text-lavender-ink">
                  01. Add a video
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lavender-muted">
                  Write a name, tell us what it is about, and pick your video file. You
                  cannot save until all three are filled in, and the episode number is added
                  for you.
                </p>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-lavender-ink">
                  02. Easy buttons
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lavender-muted">
                  Press the right arrow to jump ahead 10s. Press the left arrow to go back
                  10s. Press Space to pause, and press Space again to keep watching.
                </p>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-lavender-ink">
                  03. Next episode plays
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lavender-muted">
                  When Episode 1 finishes, Episode 2 waits 5 seconds and then plays all by
                  itself so you can keep watching without stopping!
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-lavender-border bg-lavender-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-lavender-muted sm:flex-row sm:px-8">
          <span className="font-display text-sm font-bold text-lavender-ink">Z Family</span>
          <span>Only you can see these videos. They stay safe right on this device.</span>
        </div>
      </footer>

      <AddVideoModal
        isOpen={isAddOpen}
        nextEpisodeNumber={nextEpisodeNumber}
        onClose={() => setIsAddOpen(false)}
        onSave={handleSaveVideo}
      />

      <VideoPlayerModal
        episodes={episodes}
        currentEpisode={activeEpisode}
        onSelectEpisode={(ep) => setActiveEpisodeId(ep.id)}
        onClose={() => setActiveEpisodeId(null)}
        onDelete={(id) => void handleDeleteVideo(id)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-soft-enter fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-lavender-ink px-5 py-3 text-sm font-semibold text-white shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
