import type { Episode, StoredEpisodeRecord } from '../types';

const DB_NAME = 'z_family_videos_db';
const DB_VERSION = 1;
const STORE_NAME = 'episodes';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open video storage.'));
  });
}

function recordToEpisode(record: StoredEpisodeRecord, episodeNumber: number): Episode {
  return {
    id: record.id,
    episodeNumber,
    title: record.title,
    description: record.description,
    fileName: record.fileName,
    mimeType: record.mimeType,
    fileSize: record.fileSize,
    duration: record.duration,
    thumbnailDataUrl: record.thumbnailDataUrl,
    createdAt: record.createdAt,
    videoUrl: URL.createObjectURL(record.videoBlob),
  };
}

export async function getAllEpisodes(): Promise<Episode[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const records = (request.result as StoredEpisodeRecord[]).sort(
        (a, b) => a.createdAt - b.createdAt
      );
      const episodes = records.map((record, index) => recordToEpisode(record, index + 1));
      resolve(episodes);
    };

    request.onerror = () => reject(request.error ?? new Error('Could not read your videos.'));
    tx.oncomplete = () => db.close();
  });
}

export async function captureVideoMeta(
  file: File
): Promise<{ duration: number; thumbnailDataUrl: string | null }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const finish = (duration: number, thumbnailDataUrl: string | null) => {
      if (settled) return;
      settled = true;
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve({ duration, thumbnailDataUrl });
    };

    const timeout = window.setTimeout(() => {
      const fallbackDuration = Number.isFinite(video.duration) ? video.duration : 0;
      finish(fallbackDuration, null);
    }, 4000);

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const targetTime = duration > 1 ? Math.min(1.2, duration * 0.2) : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        window.clearTimeout(timeout);
        finish(duration, null);
      }
    };

    video.onseeked = () => {
      window.clearTimeout(timeout);
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      try {
        const width = video.videoWidth || 640;
        const height = video.videoHeight || 360;
        const maxWidth = 640;
        const scale = Math.min(1, maxWidth / width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          finish(duration, dataUrl);
          return;
        }
      } catch {
        // Fallback cleanly to no thumbnail if canvas capture fails
      }
      finish(duration, null);
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      finish(0, null);
    };

    video.src = objectUrl;
  });
}

export async function saveEpisode(input: {
  title: string;
  description: string;
  file: File;
}): Promise<StoredEpisodeRecord> {
  const { duration, thumbnailDataUrl } = await captureVideoMeta(input.file);
  const record: StoredEpisodeRecord = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    description: input.description.trim(),
    fileName: input.file.name,
    mimeType: input.file.type || 'video/mp4',
    fileSize: input.file.size,
    duration,
    thumbnailDataUrl,
    createdAt: Date.now(),
    videoBlob: input.file,
  };

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.add(record);

    request.onsuccess = () => resolve(record);
    request.onerror = () => reject(request.error ?? new Error('Could not save your video.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteEpisode(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not remove your video.'));
    tx.oncomplete = () => db.close();
  });
}

export function revokeEpisodeUrls(episodes: Episode[]) {
  episodes.forEach((ep) => {
    if (ep.videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(ep.videoUrl);
    }
  });
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  if (mb >= 1000) {
    return `${(mb / 1024).toFixed(1)} GB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function formatSimpleDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
  });
}
