import React, { useEffect, useRef, useState } from 'react';
import { Check, Film, Upload, X } from 'lucide-react';
import { formatFileSize } from '../lib/videoStore';

interface AddVideoModalProps {
  isOpen: boolean;
  nextEpisodeNumber: number;
  onClose: () => void;
  onSave: (input: { title: string; description: string; file: File }) => Promise<void>;
}

export function AddVideoModal({
  isOpen,
  nextEpisodeNumber,
  onClose,
  onSave,
}: AddVideoModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSaving, onClose]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const resetAndClose = () => {
    if (isSaving) return;
    setTitle('');
    setDescription('');
    setFile(null);
    setErrorMessage(null);
    setTriedSubmit(false);
    onClose();
  };

  const hasName = title.trim().length > 0;
  const hasDescription = description.trim().length > 0;
  const hasFile = file !== null;
  const canSubmit = hasName && hasDescription && hasFile;

  const pickFile = (picked: File | null | undefined) => {
    if (!picked) return;
    if (!picked.type.startsWith('video/')) {
      setErrorMessage('Oops! That is not a video file. Please pick a video.');
      return;
    }
    setErrorMessage(null);
    setFile(picked);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTriedSubmit(true);
    setErrorMessage(null);

    if (!canSubmit || !file) {
      if (!hasName) {
        setErrorMessage('Please write a name for your video first.');
      } else if (!hasDescription) {
        setErrorMessage('Please tell us a little bit about your video.');
      } else if (!hasFile) {
        setErrorMessage('Please pick a video file first.');
      }
      return;
    }

    try {
      setIsSaving(true);
      await onSave({ title, description, file });
      setTitle('');
      setDescription('');
      setFile(null);
      setTriedSubmit(false);
      onClose();
    } catch {
      setErrorMessage('Sorry, we could not save that video. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#201438]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          resetAndClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-video-title"
    >
      <div className="animate-soft-enter relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-lavender-border bg-lavender-surface p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-lavender-accent tabular-nums">
              Episode {nextEpisodeNumber} · Numbered for you
            </p>
            <h2
              id="add-video-title"
              className="mt-1 text-2xl font-bold tracking-tight text-lavender-ink sm:text-3xl"
            >
              Add a new video
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-lavender-muted">
              Fill in all three things below to save your video. Only you can see it!
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={isSaving}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lavender-muted transition-colors hover:bg-lavender-soft hover:text-lavender-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {/* Step 1: Name */}
          <div>
            <label
              htmlFor="video-name-input"
              className="block text-sm font-semibold text-lavender-ink"
            >
              1. Name your video
            </label>
            <input
              ref={nameInputRef}
              id="video-name-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Example: Fun day at the park"
              maxLength={100}
              className="mt-2 w-full rounded-xl border border-lavender-border bg-lavender-canvas px-4 py-3 text-base text-lavender-ink placeholder:text-lavender-subtle transition-colors focus:border-lavender-accent focus:bg-lavender-surface focus:outline-none focus:ring-2 focus:ring-lavender-accent/25"
            />
            {triedSubmit && !hasName && (
              <p className="mt-1.5 text-xs font-medium text-[#a12a57]">
                Please write a name.
              </p>
            )}
          </div>

          {/* Step 2: Description */}
          <div>
            <label
              htmlFor="video-desc-input"
              className="block text-sm font-semibold text-lavender-ink"
            >
              2. Tell us about this video
            </label>
            <textarea
              id="video-desc-input"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Example: We played on the swings and ate ice cream!"
              rows={3}
              maxLength={400}
              className="mt-2 w-full resize-none rounded-xl border border-lavender-border bg-lavender-canvas px-4 py-3 text-base leading-relaxed text-lavender-ink placeholder:text-lavender-subtle transition-colors focus:border-lavender-accent focus:bg-lavender-surface focus:outline-none focus:ring-2 focus:ring-lavender-accent/25"
            />
            {triedSubmit && !hasDescription && (
              <p className="mt-1.5 text-xs font-medium text-[#a12a57]">
                Please write what this video is about.
              </p>
            )}
          </div>

          {/* Step 3: Pick File */}
          <div>
            <span className="block text-sm font-semibold text-lavender-ink">
              3. Pick your video file
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => pickFile(e.target.files?.[0])}
              className="hidden"
            />

            {!file ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                className={`mt-2 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent ${
                  isDragging
                    ? 'border-lavender-accent bg-lavender-soft'
                    : 'border-lavender-border bg-lavender-canvas hover:border-lavender-accent hover:bg-lavender-soft/60'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-lavender-soft text-lavender-accent">
                  <Upload className="h-6 w-6" />
                </div>
                <span className="mt-3 text-base font-semibold text-lavender-ink">
                  Choose a video file
                </span>
                <span className="mt-1 text-sm text-lavender-muted">
                  Click here or drop your video inside this box
                </span>
              </button>
            ) : (
              <div className="mt-2 overflow-hidden rounded-xl border border-lavender-border bg-lavender-canvas">
                {previewUrl && (
                  <div className="aspect-video w-full bg-[#1e1530]">
                    <video
                      src={previewUrl}
                      controls
                      preload="metadata"
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lavender-soft text-lavender-accent">
                      <Film className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-lavender-ink">
                        {file.name}
                      </p>
                      <p className="text-xs text-lavender-muted tabular-nums">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-lavender-accent transition-colors hover:bg-lavender-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent"
                  >
                    Pick another
                  </button>
                </div>
              </div>
            )}

            {triedSubmit && !hasFile && (
              <p className="mt-1.5 text-xs font-medium text-[#a12a57]">
                Please pick a video file.
              </p>
            )}
          </div>

          {/* Simple ready checklist */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-lavender-border pt-4 text-xs text-lavender-muted">
            <span className={`inline-flex items-center gap-1.5 ${hasName ? 'font-semibold text-lavender-accent' : ''}`}>
              <Check className={`h-3.5 w-3.5 ${hasName ? 'opacity-100' : 'opacity-30'}`} />
              Name
            </span>
            <span className={`inline-flex items-center gap-1.5 ${hasDescription ? 'font-semibold text-lavender-accent' : ''}`}>
              <Check className={`h-3.5 w-3.5 ${hasDescription ? 'opacity-100' : 'opacity-30'}`} />
              About text
            </span>
            <span className={`inline-flex items-center gap-1.5 ${hasFile ? 'font-semibold text-lavender-accent' : ''}`}>
              <Check className={`h-3.5 w-3.5 ${hasFile ? 'opacity-100' : 'opacity-30'}`} />
              Video file
            </span>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-xl bg-[#fce8f0] px-4 py-3 text-sm font-medium text-[#8b1e49]"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={isSaving}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-lavender-muted transition-colors hover:bg-lavender-soft hover:text-lavender-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit || isSaving}
              className="rounded-xl bg-lavender-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lavender-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender-accent disabled:cursor-not-allowed disabled:bg-lavender-mist disabled:text-lavender-subtle whitespace-nowrap shrink-0 tabular-nums"
            >
              {isSaving ? 'Saving your video...' : `Save Episode ${nextEpisodeNumber}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
