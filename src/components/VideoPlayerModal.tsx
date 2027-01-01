import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Maximize2,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Episode } from '../types';
import { formatDuration, formatSimpleDate } from '../lib/videoStore';

interface VideoPlayerModalProps {
  episodes: Episode[];
  currentEpisode: Episode | null;
  onSelectEpisode: (episode: Episode) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
}

interface FeedbackFlash {
  id: number;
  label: string;
  kind: 'back' | 'forward' | 'play' | 'pause';
}

const NEXT_EPISODE_DELAY_SECONDS = 5;

export function VideoPlayerModal({
  episodes,
  currentEpisode,
  onSelectEpisode,
  onClose,
  onDelete,
}: VideoPlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerFrameRef = useRef<HTMLDivElement>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [endedState, setEndedState] = useState<'none' | 'countdown' | 'last'>('none');
  const [countdown, setCountdown] = useState(NEXT_EPISODE_DELAY_SECONDS);
  const [flash, setFlash] = useState<FeedbackFlash | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const currentIndex = currentEpisode
    ? episodes.findIndex((ep) => ep.id === currentEpisode.id)
    : -1;
  const nextEpisode =
    currentIndex >= 0 && currentIndex < episodes.length - 1
      ? episodes[currentIndex + 1]
      : null;
  const firstEpisode = episodes.length > 0 ? episodes[0] : null;

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const showFlash = useCallback((label: string, kind: FeedbackFlash['kind']) => {
    setFlash({ id: Date.now() + Math.random(), label, kind });
  }, []);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      clearCountdown();
      setEndedState('none');
      const total = Number.isFinite(video.duration) ? video.duration : duration;
      const target = Math.max(0, Math.min(total || video.currentTime + Math.max(0, deltaSeconds), video.currentTime + deltaSeconds));
      video.currentTime = target;
      setCurrentTime(target);
      showFlash(deltaSeconds > 0 ? '+10s' : '-10s', deltaSeconds > 0 ? 'forward' : 'back');
    },
    [clearCountdown, duration, showFlash]
  );

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (endedState !== 'none') {
      clearCountdown();
      setEndedState('none');
      video.currentTime = 0;
      void video.play().catch(() => {});
      showFlash('Play', 'play');
      return;
    }

    if (video.paused || video.ended) {
      void video.play().catch(() => {});
      showFlash('Play', 'play');
    } else {
      video.pause();
      showFlash('Paused', 'pause');
    }
  }, [clearCountdown, endedState, showFlash]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = playerFrameRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void container.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const handlePlayNextNow = useCallback(() => {
    clearCountdown();
    setEndedState('none');
    if (nextEpisode) {
      onSelectEpisode(nextEpisode);
    }
  }, [clearCountdown, nextEpisode, onSelectEpisode]);

  const handleReplay = useCallback(() => {
    const video = videoRef.current;
    clearCountdown();
    setEndedState('none');
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => {});
    }
  }, [clearCountdown]);

  // Lock page scroll while watching
  useEffect(() => {
    if (!currentEpisode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [currentEpisode]);

  // Reset player state when episode changes and start playing
  useEffect(() => {
    clearCountdown();
    setEndedState('none');
    setCountdown(NEXT_EPISODE_DELAY_SECONDS);
    setCurrentTime(0);
    setDuration(currentEpisode?.duration ?? 0);
    setConfirmingDelete(false);
    setFlash(null);

    const video = videoRef.current;
    if (video && currentEpisode) {
      video.currentTime = 0;
      video.muted = isMuted;
      void video.play().catch(() => {
        setIsPlaying(false);
      });
    }
    return () => clearCountdown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEpisode?.id]);

  // 5-second countdown to next episode
  useEffect(() => {
    if (endedState !== 'countdown' || !nextEpisode) return;
    clearCountdown();
    setCountdown(NEXT_EPISODE_DELAY_SECONDS);

    countdownTimerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearCountdown();
          setEndedState('none');
          onSelectEpisode(nextEpisode);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearCountdown();
  }, [clearCountdown, endedState, nextEpisode, onSelectEpisode]);

  // Keyboard shortcuts: Left Arrow (-10s), Right Arrow (+10s), Space (Play/Pause), Escape (Close)
  useEffect(() => {
    if (!currentEpisode) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || target?.isContentEditable) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        seekBy(10);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        seekBy(-10);
      } else if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        togglePlayPause();
      } else if (event.key === 'Escape') {
        if (document.fullscreenElement) return;
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentEpisode, onClose, seekBy, togglePlayPause]);

  if (!currentEpisode) return null;

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - countdown / NEXT_EPISODE_DELAY_SECONDS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1330]/82 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Watching Episode ${currentEpisode.episodeNumber}: ${currentEpisode.title}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="animate-soft-enter flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-lavender-border/40 bg-lavender-canvas shadow-2xl">
        {/* Player Top Strip */}
        <div className="flex items-center justify-between gap-4 border-b border-lavender-border bg-lavender-surface px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-lavender-accent tabular-nums">
              Episode {currentEpisode.episodeNumber} of {episodes.length}
            </p>
            <h2 className="truncate font-display text-lg font-bold text-lavender-ink sm:text-xl">
              {currentEpisode.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close video"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-lavender-muted transition-colors hover:bg-lavender-soft hover:text-lavender-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
          >
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>

        {/* Main Content Grid */}
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_320px]">
          {/* Left: Video + Friendly Controls */}
          <div className="flex flex-col bg-lavender-canvas p-4 sm:p-6">
            <div
              ref={playerFrameRef}
              className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#160e26] shadow-md"
            >
              <video
                ref={videoRef}
                key={currentEpisode.id}
                src={currentEpisode.videoUrl}
                playsInline
                onClick={togglePlayPause}
                onPlay={() => {
                  setIsPlaying(true);
                  if (endedState !== 'none') {
                    clearCountdown();
                    setEndedState('none');
                  }
                }}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  if (Number.isFinite(e.currentTarget.duration)) {
                    setDuration(e.currentTarget.duration);
                  }
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  if (nextEpisode) {
                    setEndedState('countdown');
                  } else {
                    setEndedState('last');
                  }
                }}
                className="h-full w-full cursor-pointer object-contain"
              />

              {/* Animated feedback pop when pressing arrows or space */}
              {flash && (
                <div
                  key={flash.id}
                  className="animate-seek-pop pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="flex items-center gap-2 rounded-2xl bg-[#271b40]/88 px-5 py-3 text-lg font-bold text-white shadow-lg tabular-nums">
                    {flash.kind === 'back' && <Rewind className="h-6 w-6 text-[#d5c5ff]" />}
                    {flash.kind === 'forward' && <FastForward className="h-6 w-6 text-[#d5c5ff]" />}
                    {flash.kind === 'play' && <Play className="h-6 w-6 fill-current text-[#d5c5ff]" />}
                    {flash.kind === 'pause' && <Pause className="h-6 w-6 fill-current text-[#d5c5ff]" />}
                    <span>{flash.label}</span>
                  </div>
                </div>
              )}

              {/* 5-second Auto-Next Countdown Overlay */}
              {endedState === 'countdown' && nextEpisode && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1c1330]/88 p-6 text-center text-white backdrop-blur-[2px]">
                  <p className="text-sm font-medium text-[#d8cafc] tabular-nums">
                    Yay! Episode {currentEpisode.episodeNumber} is done.
                  </p>

                  <div className="relative mt-4 flex h-24 w-24 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={ringRadius}
                        fill="none"
                        stroke="#b69df8"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className="transition-[stroke-dashoffset] duration-700 ease-linear"
                      />
                    </svg>
                    <span className="absolute font-display text-3xl font-bold tabular-nums">
                      {countdown}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-2xl font-bold">
                    Next up: Episode {nextEpisode.episodeNumber}
                  </h3>
                  <p className="mt-1 max-w-md truncate text-sm text-[#e4dafd]">
                    {nextEpisode.title}
                  </p>
                  <p className="mt-1 text-xs text-[#cbbaf8] tabular-nums">
                    Starts by itself in {countdown} {countdown === 1 ? 'second' : 'seconds'}...
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handlePlayNextNow}
                      className="inline-flex items-center gap-2 rounded-xl bg-lavender-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover whitespace-nowrap shrink-0"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Play now
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearCountdown();
                        setEndedState('none');
                      }}
                      className="rounded-xl bg-white/15 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
                    >
                      Wait, stop
                    </button>
                  </div>
                </div>
              )}

              {/* Finished the very last episode */}
              {endedState === 'last' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1c1330]/88 p-6 text-center text-white backdrop-blur-[2px]">
                  <h3 className="font-display text-2xl font-bold sm:text-3xl">
                    All done!
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-[#e4dafd]">
                    You finished the very last episode. Great job watching!
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleReplay}
                      className="inline-flex items-center gap-2 rounded-xl bg-lavender-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Watch again
                    </button>
                    {episodes.length > 1 && firstEpisode && (
                      <button
                        type="button"
                        onClick={() => onSelectEpisode(firstEpisode)}
                        className="rounded-xl bg-white/15 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
                      >
                        Go to Episode 1
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Scrub Bar */}
            <div className="mt-4">
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={(e) => {
                  const nextTime = Number(e.target.value);
                  if (videoRef.current) {
                    videoRef.current.currentTime = nextTime;
                  }
                  setCurrentTime(nextTime);
                  clearCountdown();
                  setEndedState('none');
                }}
                aria-label="Move inside the video"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-lavender-mist accent-lavender-accent"
                style={{
                  background: `linear-gradient(to right, #7353cf ${progressPercent}%, #e3d9f7 ${progressPercent}%)`,
                }}
              />
              <div className="mt-1.5 flex items-center justify-between text-xs font-medium text-lavender-muted tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Big Kid-Friendly Controls */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-lavender-surface px-4 text-sm font-semibold text-lavender-ink border border-lavender-border transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                >
                  <Rewind className="h-4 w-4 text-lavender-accent" />
                  Back 10s
                </button>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-lavender-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      Play
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-lavender-surface px-4 text-sm font-semibold text-lavender-ink border border-lavender-border transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                >
                  Ahead 10s
                  <FastForward className="h-4 w-4 text-lavender-accent" />
                </button>

                {nextEpisode && (
                  <button
                    type="button"
                    onClick={handlePlayNextNow}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-lavender-soft px-4 text-sm font-semibold text-lavender-accent transition-colors hover:bg-lavender-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
                  >
                    <SkipForward className="h-4 w-4" />
                    Next
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Turn sound on' : 'Turn sound off'}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender-border bg-lavender-surface text-lavender-ink transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Make video big"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-lavender-border bg-lavender-surface text-lavender-ink transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Easy keyboard key guide */}
            <p className="mt-4 text-xs text-lavender-muted">
              Easy keys: press <strong className="font-semibold text-lavender-ink">←</strong> to go back 10s
              {' · '}
              <strong className="font-semibold text-lavender-ink">Space</strong> to pause or play
              {' · '}
              <strong className="font-semibold text-lavender-ink">→</strong> to jump ahead 10s
            </p>

            {/* About this video */}
            <div className="mt-5 border-t border-lavender-border pt-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs text-lavender-subtle tabular-nums">
                    Episode {currentEpisode.episodeNumber} · Saved on {formatSimpleDate(currentEpisode.createdAt)}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-lavender-muted">
                    {currentEpisode.description}
                  </p>
                </div>

                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-lavender-subtle transition-colors hover:bg-[#fce8f0] hover:text-[#8b1e49] whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove video
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDelete(currentEpisode.id)}
                      className="rounded-lg bg-[#8b1e49] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#701639] whitespace-nowrap shrink-0"
                    >
                      Yes, remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-lavender-muted hover:bg-lavender-soft whitespace-nowrap shrink-0"
                    >
                      Keep
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Episode List */}
          <aside className="border-t border-lavender-border bg-lavender-surface p-5 lg:border-l lg:border-t-0">
            <h3 className="font-display text-base font-bold text-lavender-ink">
              All episodes ({episodes.length})
            </h3>
            <p className="mt-0.5 text-xs text-lavender-muted">
              Click any video to watch it now.
            </p>

            <div className="mt-4 space-y-2.5">
              {episodes.map((ep) => {
                const isActive = ep.id === currentEpisode.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onSelectEpisode(ep)}
                    className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent ${
                      isActive
                        ? 'bg-lavender-soft text-lavender-ink'
                        : 'hover:bg-lavender-canvas text-lavender-muted'
                    }`}
                  >
                    <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-lavender-mist">
                      {ep.thumbnailDataUrl ? (
                        <img
                          src={ep.thumbnailDataUrl}
                          alt={ep.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-bold text-lavender-accent tabular-nums">
                          Ep {ep.episodeNumber}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold tabular-nums ${
                          isActive ? 'text-lavender-accent' : 'text-lavender-subtle'
                        }`}
                      >
                        Episode {ep.episodeNumber}
                        {isActive ? ' · Playing' : ep.duration > 0 ? ` · ${formatDuration(ep.duration)}` : ''}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-lavender-ink">
                        {ep.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
