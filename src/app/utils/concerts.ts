import { Concert } from '../models/concert-model';
import { concertType } from '../models/enum/concertType';
import { ArchiveConcert } from '../data/concerts-archive';
import { parseDate } from './date';
import { MediaView, toMediaView } from './medias';
import { safeExternalUrl } from './url';
import { isoDay, slugify } from './slug';

export interface ConcertPhoto {
  url: string;
  thumbUrl: string;
  description: string;
}

/** Représentation unifiée d'un concert pour l'affichage. */
export interface ConcertView {
  key: string;
  /** Adresse de la page : /concert/<slug> */
  slug: string;
  id: number | null;
  title: string;
  city: string;
  address: string | null;
  date: Date;
  descriptions: string[];
  mapsUrl: string | null;
  typeLabel: string;
  imageUrl: string | null;
  /** Photos du concert : fichier pleine taille et miniature (URL absolues). */
  photos: ConcertPhoto[];
  /** Photos et vidéos du concert. */
  medias: MediaView[];
}

const TYPE_LABELS: Record<string, string> = {
  'fete-musique': 'Fête de la musique',
  'festival': 'Festival',
  'festivals': 'Festival',
  'soiree': 'Soirée',
  'prive': 'Privé',
  ...Object.fromEntries(Object.entries(concertType).map(([k, v]) => [k, v.charAt(0).toUpperCase() + v.slice(1)]))
};

function typeLabel(type: string | null | undefined): string {
  if (!type) {
    return 'Concert';
  }
  return TYPE_LABELS[type] ?? type.charAt(0).toUpperCase() + type.slice(1);
}

const sameDay = (a: Date, b: Date) => isoDay(a) === isoDay(b);
const slugFor = (date: Date, title: string) => `${isoDay(date)}-${slugify(title) || 'concert'}`;

function fromApi(c: Concert): ConcertView | null {
  const date = parseDate(c.date, c.time);
  if (!date || !c.title) {
    return null;
  }
  const descriptions = (Array.isArray(c.description) ? c.description : [c.description])
    .filter((d): d is string => typeof d === 'string' && d.trim().length > 0);
  const medias = (c.medias ?? [])
    .map(toMediaView)
    .filter((m): m is MediaView => m !== null && m.kind !== 'audio');
  const photos = medias
    .filter(m => m.kind === 'image')
    .map(({ url, thumbUrl, description }): ConcertPhoto => ({ url, thumbUrl, description }));
  return {
    key: `api-${c.id}`,
    slug: slugFor(date, c.title),
    id: c.id,
    title: c.title,
    city: c.city,
    address: c.address || null,
    date,
    descriptions,
    mapsUrl: safeExternalUrl(c.link_maps),
    typeLabel: typeLabel(c.type),
    // Miniature pour les vignettes de liste
    imageUrl: photos[0]?.thumbUrl ?? null,
    photos,
    medias
  };
}

function fromArchive(c: ArchiveConcert): ConcertView | null {
  const date = parseDate(c.date);
  if (!date) {
    return null;
  }
  return {
    key: `archive-${c.id}`,
    slug: slugFor(date, c.nom),
    id: null,
    title: c.nom,
    city: c.lieu,
    address: null,
    date,
    descriptions: c.description ? [c.description] : [],
    mapsUrl: safeExternalUrl(c.lienMaps),
    typeLabel: typeLabel(c.type),
    imageUrl: c.image && !c.image.startsWith('images/concerts/') ? c.image : null,
    photos: [],
    medias: []
  };
}

/** API + archives fusionnées (l'API l'emporte le même jour), du plus récent au plus ancien. */
export function buildConcertViews(api: Concert[], archive: ArchiveConcert[]): ConcertView[] {
  const fromApiViews = api.map(fromApi).filter((c): c is ConcertView => c !== null);
  const fromArchiveViews = archive
    .map(fromArchive)
    .filter((c): c is ConcertView => c !== null)
    .filter(a => !fromApiViews.some(c => sameDay(c.date, a.date)));

  const all = [...fromApiViews, ...fromArchiveViews].sort((a, b) => b.date.getTime() - a.date.getTime());

  // Slugs uniques même si deux concerts portent le même titre le même jour
  const seen = new Map<string, number>();
  for (const c of all) {
    const n = (seen.get(c.slug) ?? 0) + 1;
    seen.set(c.slug, n);
    if (n > 1) {
      c.slug = `${c.slug}-${n}`;
    }
  }
  return all;
}
