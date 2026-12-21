import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ConcertService } from '../services/concert-service';
import { Concert } from '../models/concert-model';
import { concertType } from '../models/enum/concertType';
import { parseDate } from '../utils/date';
import { mediaUrl, safeExternalUrl } from '../utils/url';

/** Concert historique stocké dans public/data/concerts.json. */
interface ArchiveConcert {
  id: number;
  nom: string;
  lieu: string;
  date: string;
  description: string;
  image: string | null;
  lienMaps: string | null;
  type: string;
}

/** Représentation unifiée d'un concert pour l'affichage. */
export interface ConcertView {
  key: string;
  id: number | null;
  title: string;
  city: string;
  address: string | null;
  date: Date;
  descriptions: string[];
  mapsUrl: string | null;
  typeLabel: string;
  imageUrl: string | null;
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

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

@Injectable({ providedIn: 'root' })
export class ConcertStore {
  private concertService = inject(ConcertService);
  private http = inject(HttpClient);

  private _concerts = signal<Concert[]>([]);
  private _archive = signal<ArchiveConcert[]>([]);
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);
  private _loaded = false;

  /** Concerts bruts de l'API (utilisés par l'administration). */
  concerts = this._concerts.asReadonly();
  loading = this._loading.asReadonly();
  error = this._error.asReadonly();

  /** API + archives locales fusionnées, du plus récent au plus ancien. */
  all = computed<ConcertView[]>(() => {
    const fromApi = this._concerts()
      .map(c => this.fromApi(c))
      .filter((c): c is ConcertView => c !== null);

    const fromArchive = this._archive()
      .map(c => this.fromArchive(c))
      .filter((c): c is ConcertView => c !== null)
      // Un concert déjà saisi dans l'API le même jour remplace l'archive
      .filter(a => !fromApi.some(c => sameDay(c.date, a.date)));

    return [...fromApi, ...fromArchive].sort((a, b) => b.date.getTime() - a.date.getTime());
  });

  upcoming = computed(() => {
    const now = Date.now();
    return this.all().filter(c => c.date.getTime() > now).reverse();
  });

  past = computed(() => {
    const now = Date.now();
    return this.all().filter(c => c.date.getTime() <= now);
  });

  next = computed(() => this.upcoming()[0] ?? null);

  /** Charge les concerts (une seule fois, sauf si force = true). */
  public load(force = false): void {
    if ((this._loaded && !force) || this._loading()) {
      return;
    }
    this._loading.set(true);
    this._error.set(null);

    forkJoin({
      api: this.concertService.getAll().pipe(
        catchError(() => {
          this._error.set('Impossible de charger les derniers concerts.');
          return of<Concert[]>([]);
        })
      ),
      archive: this.http.get<ArchiveConcert[]>('data/concerts.json').pipe(catchError(() => of<ArchiveConcert[]>([])))
    }).subscribe(({ api, archive }) => {
      this._concerts.set(Array.isArray(api) ? api : []);
      this._archive.set(Array.isArray(archive) ? archive : []);
      this._loaded = true;
      this._loading.set(false);
    });
  }

  /** Compatibilité : recharge les concerts de l'API. */
  public getAllConcerts(): void {
    this.load(true);
  }

  public remove(id: number): void {
    this._concerts.update(list => list.filter(c => c.id !== id));
  }

  private fromApi(c: Concert): ConcertView | null {
    const date = parseDate(c.date, c.time);
    if (!date) {
      return null;
    }
    const descriptions = (Array.isArray(c.description) ? c.description : [c.description])
      .filter((d): d is string => typeof d === 'string' && d.trim().length > 0);
    // Miniature si disponible (affichage en vignette), sinon le fichier d'origine
    const image = c.medias?.map(m => mediaUrl(m.thumbnailUrl) ?? mediaUrl(m.url)).find(u => u !== null) ?? null;
    return {
      key: `api-${c.id}`,
      id: c.id,
      title: c.title,
      city: c.city,
      address: c.address || null,
      date,
      descriptions,
      mapsUrl: safeExternalUrl(c.link_maps),
      typeLabel: typeLabel(c.type),
      imageUrl: image
    };
  }

  private fromArchive(c: ArchiveConcert): ConcertView | null {
    const date = parseDate(c.date);
    if (!date) {
      return null;
    }
    return {
      key: `archive-${c.id}`,
      id: null,
      title: c.nom,
      city: c.lieu,
      address: null,
      date,
      descriptions: c.description ? [c.description] : [],
      mapsUrl: safeExternalUrl(c.lienMaps),
      typeLabel: typeLabel(c.type),
      imageUrl: c.image && !c.image.startsWith('images/concerts/') ? c.image : null
    };
  }
}
