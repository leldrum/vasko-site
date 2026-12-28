import { Injectable, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { Observable, timeout } from 'rxjs';
import { MediaService } from '../services/media-service';
import { Media } from '../models/media-model';
import { parseDate } from '../utils/date';
import { mediaUrl } from '../utils/url';

export type MediaKind = 'image' | 'video' | 'audio';
export type MediaOrigin = 'concert' | 'repetition' | 'autre';

/** Concert ou répétition auquel un média est rattaché. */
export interface MediaEvent {
  key: string;
  title: string;
  city: string;
  date: Date | null;
}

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
  event: MediaEvent | null;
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

function eventOf(m: Media): MediaEvent | null {
  if (m.concert) {
    return {
      key: `concert-${m.concert.id}`,
      title: m.concert.title || 'Concert',
      city: m.concert.city ?? '',
      date: parseDate(m.concert.date, m.concert.time)
    };
  }
  if (m.rehearsal) {
    return { key: `repetition-${m.rehearsal.id}`, title: 'Répétition', city: '', date: parseDate(m.rehearsal.date) };
  }
  return null;
}

interface MediasSnapshot {
  fetchedAt: number;
  medias: Media[];
}

/** Médias lus au pré-rendu, transmis au navigateur dans la page. */
const MEDIAS_KEY = makeStateKey<MediasSnapshot>('vasko-medias');
/** Délai max d'attente de l'API pendant le pré-rendu (build). */
const PRERENDER_API_TIMEOUT = 5000;
/** Au-delà de cet âge, les données pré-rendues sont rafraîchies en arrière-plan. */
const STALE_AFTER_MS = 5 * 60_000;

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
              thumbUrl: mediaUrl(m.thumbnailUrl) ?? url,
              description: m.description ?? '',
              kind: kindOf(m),
              origin: originOf(m),
              event: eventOf(m),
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
    // Page pré-rendue : médias déjà inclus dans la page
    if (!force && !this.isServer && this.transferState.hasKey(MEDIAS_KEY)) {
      const snapshot = this.transferState.get(MEDIAS_KEY, null);
      this.transferState.remove(MEDIAS_KEY);
      if (snapshot && Array.isArray(snapshot.medias)) {
        this._medias.set(snapshot.medias);
        this._loaded = true;
        if (Date.now() - snapshot.fetchedAt > STALE_AFTER_MS) {
          this.request().subscribe({
            next: data => Array.isArray(data) && this._medias.set(data),
            error: () => undefined
          });
        }
        return;
      }
    }
    this._loading.set(true);
    this._error.set(null);
    this.request().subscribe({
      next: data => {
        const list = Array.isArray(data) ? data : [];
        if (this.isServer) {
          this.transferState.set(MEDIAS_KEY, { fetchedAt: Date.now(), medias: list });
        }
        this._medias.set(list);
        this._loaded = true;
        this._loading.set(false);
      },
      error: () => {
        // Au pré-rendu, la page garde l'état « chargement » : le navigateur réessaiera
        if (this.isServer) {
          return;
        }
        this._error.set('Impossible de charger les médias pour le moment.');
        this._loading.set(false);
      }
    });
  }

  private request(): Observable<Media[]> {
    const request = this.mediaService.getAll();
    return this.isServer ? request.pipe(timeout(PRERENDER_API_TIMEOUT)) : request;
  }

  /** Compatibilité : recharge tous les médias. */
  public getAllMedias(): void {
    this.load(true);
  }

  public remove(id: number): void {
    this._medias.update(list => list.filter(m => m.id !== id));
  }
}
