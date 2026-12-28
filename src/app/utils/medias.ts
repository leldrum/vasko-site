import { Media } from '../models/media-model';
import { parseDate } from './date';
import { mediaUrl } from './url';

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

/** Média de l'API prêt à afficher, ou null si son adresse n'est pas valide. */
export function toMediaView(m: Media): MediaView | null {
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
}
