export interface StoredEpisodeRecord {
  id: string;
  title: string;
  description: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  duration: number;
  thumbnailDataUrl: string | null;
  createdAt: number;
  videoBlob: Blob;
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  description: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  duration: number;
  thumbnailDataUrl: string | null;
  createdAt: number;
  videoUrl: string;
}
