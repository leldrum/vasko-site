import { Injectable, computed, inject, signal } from '@angular/core';
import { MediaService } from '../services/media-service';
import { Media } from '../models/media-model';
import { mediaUrl } from '../utils/url';

export type MediaKind = 'image' | 'video' | 'audio';
export type MediaOrigin = 'concert' | 'repetition' | 'autre';

/** Média prêt à afficher. */
export interface MediaView {
  id: number;
  /** Fichier pleine taille (visionneuse). */
  url: string;
  /** Miniature pour les grilles, ou le fichier pleine taille à défaut. */
  thumbUrl: string;
  description: string;
  kind: MediaKind;
  origin: MediaOrigin;
  uploadedAt: string | null;
}

function kindOf(m: Media): MediaKind {
  const mime = (m.mimeType ?? '').toLowerCase();
  const type = String(m.type ?? '').toLowerCase();
  if (mime.startsWith('video/') || type === 'video' || type === 'vidéo') {
    return 'video';
  }
  if (mime.startsWith('audio/') || type === 'audio') {
    return 'audio';
  }
  return 'image';
}

function originOf(m: Media): MediaOrigin {
  const raw = m as Media & { concert?: unknown; rehearsal?: unknown };
  if (raw.concert_id || raw.concert) {
    return 'concert';
  }
  if (raw.rehearsal_id || raw.rehearsal) {
    return 'repetition';
  }
  return 'autre';
}

@Injectable({ providedIn: 'root' })
export class MediaStore {
  private mediaService = inject(MediaService);

  private _medias = signal<Media[]>([]);
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);
  private _loaded = false;

  medias = this._medias.asReadonly();
  loading = this._loading.asReadonly();
  error = this._error.asReadonly();

  /** Médias valides, du plus récent au plus ancien. */
  views = computed<MediaView[]>(() =>
    this._medias()
      .map((m): MediaView | null => {
        const url = mediaUrl(m.url);
        return url
          ? {
              id: m.id,
              url,
              thumbUrl: mediaUrl(m.thumbnailUrl) ?? url,
              description: m.description ?? '',
              kind: kindOf(m),
              origin: originOf(m),
              uploadedAt: m.uploadedAt ?? null
            }
          : null;
      })
      .filter((m): m is MediaView => m !== null)
      .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? '') || b.id - a.id)
  );

  images = computed(() => this.views().filter(m => m.kind === 'image'));

  public load(force = false): void {
    if ((this._loaded && !force) || this._loading()) {
      return;
    }
    this._loading.set(true);
    this._error.set(null);
    this.mediaService.getAll().subscribe({
      next: data => {
        this._medias.set(Array.isArray(data) ? data : []);
        this._loaded = true;
        this._loading.set(false);
      },
      error: () => {
        this._error.set('Impossible de charger les médias pour le moment.');
        this._loading.set(false);
      }
    });
  }

  /** Compatibilité : recharge tous les médias. */
  public getAllMedias(): void {
    this.load(true);
  }

  public remove(id: number): void {
    this._medias.update(list => list.filter(m => m.id !== id));
  }
}
