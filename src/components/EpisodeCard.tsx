import { useState } from 'react';
import { Film, Play, Trash2 } from 'lucide-react';
import type { Episode } from '../types';
import { formatDuration, formatSimpleDate } from '../lib/videoStore';

interface EpisodeCardProps {
  episode: Episode;
  onPlay: (episode: Episode) => void;
  onDelete: (id: string) => void;
}

export function EpisodeCard({ episode, onPlay, onDelete }: EpisodeCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-lavender-border bg-lavender-surface transition-shadow duration-200 hover:shadow-md">
      <button
        type="button"
        onClick={() => onPlay(episode)}
        className="relative aspect-video w-full overflow-hidden bg-lavender-soft text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-lavender-accent"
        aria-label={`Watch Episode ${episode.episodeNumber}: ${episode.title}`}
      >
        {episode.thumbnailDataUrl ? (
          <img
            src={episode.thumbnailDataUrl}
            alt={episode.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#ede6fb] via-[#e2d7f8] to-[#d6c7f3] text-lavender-accent">
            <Film className="h-10 w-10 opacity-80" />
            <span className="mt-2 font-display text-lg font-semibold text-lavender-ink tabular-nums">
              Episode {episode.episodeNumber}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#1e1333]/65 via-transparent to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-95" />

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-13 w-13 items-center justify-center rounded-full bg-white/92 text-lavender-accent shadow-md transition-transform duration-200 group-hover:scale-110">
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </span>
        </div>

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-semibold text-white tabular-nums">
          <span>Episode {episode.episodeNumber}</span>
          {episode.duration > 0 && <span>{formatDuration(episode.duration)}</span>}
        </div>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-lavender-subtle tabular-nums">
          <span>Episode {episode.episodeNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{formatSimpleDate(episode.createdAt)}</span>
        </div>

        <button
          type="button"
          onClick={() => onPlay(episode)}
          className="mt-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent"
        >
          <h3 className="font-display text-xl font-bold leading-snug text-lavender-ink transition-colors group-hover:text-lavender-accent">
            {episode.title}
          </h3>
        </button>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-lavender-muted">
          {episode.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-lavender-soft pt-3.5">
          <button
            type="button"
            onClick={() => onPlay(episode)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-lavender-accent transition-colors hover:text-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" />
            Watch now
          </button>

          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label={`Remove Episode ${episode.episodeNumber}`}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-lavender-subtle transition-colors hover:bg-[#fce8f0] hover:text-[#8b1e49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(episode.id)}
                className="rounded-lg bg-[#8b1e49] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#701639] whitespace-nowrap shrink-0"
              >
                Yes, remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-lavender-muted transition-colors hover:bg-lavender-soft whitespace-nowrap shrink-0"
              >
                Keep
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
