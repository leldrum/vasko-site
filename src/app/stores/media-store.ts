import { Injectable, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { timeout } from 'rxjs';
import { MediaService } from '../services/media-service';
import { Media } from '../models/media-model';
import { mediaUrl } from '../utils/url';

export type MediaKind = 'image' | 'video' | 'audio';
export type MediaOrigin = 'concert' | 'repetition' | 'autre';

/** Média prêt à afficher. */
export interface MediaView {
  id: number;
  url: string;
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

const MEDIAS_KEY = makeStateKey<Media[]>('vasko-medias');

@Injectable({ providedIn: 'root' })
export class MediaStore {
  private mediaService = inject(MediaService);
  private isServer = isPlatformServer(inject(PLATFORM_ID));
  private transferState = inject(TransferState);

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
    if (!force && !this.isServer && this.transferState.hasKey(MEDIAS_KEY)) {
      this._medias.set(this.transferState.get(MEDIAS_KEY, []));
      this.transferState.remove(MEDIAS_KEY);
      this._loaded = true;
      return;
    }
    this._loading.set(true);
    this._error.set(null);
    const request = this.mediaService.getAll();
    (this.isServer ? request.pipe(timeout(3000)) : request).subscribe({
      next: data => {
        const list = Array.isArray(data) ? data : [];
        if (this.isServer) {
          this.transferState.set(MEDIAS_KEY, list);
        }
        this._medias.set(list);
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
