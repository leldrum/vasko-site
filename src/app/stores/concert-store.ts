import { Injectable, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { Observable, of, timeout } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ConcertService } from '../services/concert-service';
import { Concert } from '../models/concert-model';
import { ARCHIVE_CONCERTS } from '../data/concerts-archive';
import { ConcertView, buildConcertViews } from '../utils/concerts';

export type { ConcertView } from '../utils/concerts';

/** Délai max d'attente de l'API pendant le pré-rendu (build). */
const PRERENDER_API_TIMEOUT = 5000;
/** Au-delà de cet âge, les données pré-rendues sont rafraîchies en arrière-plan. */
const STALE_AFTER_MS = 5 * 60_000;

interface ConcertsSnapshot {
  fetchedAt: number;
  concerts: Concert[];
}

/** Concerts lus au pré-rendu, transmis au navigateur dans la page (évite un 2e appel au chargement). */
const CONCERTS_KEY = makeStateKey<ConcertsSnapshot>('vasko-concerts');

@Injectable({ providedIn: 'root' })
export class ConcertStore {
  private concertService = inject(ConcertService);
  private isServer = isPlatformServer(inject(PLATFORM_ID));
  private transferState = inject(TransferState);

  private _concerts = signal<Concert[]>([]);
  private _loading = signal<boolean>(false);
  private _loaded = signal<boolean>(false);
  private _error = signal<string | null>(null);

  /** Concerts bruts de l'API (utilisés par l'administration). */
  concerts = this._concerts.asReadonly();
  loading = this._loading.asReadonly();
  loaded = this._loaded.asReadonly();
  error = this._error.asReadonly();

  /** API + archives fusionnées, du plus récent au plus ancien. */
  all = computed<ConcertView[]>(() => buildConcertViews(this._concerts(), ARCHIVE_CONCERTS));

  upcoming = computed(() => {
    const now = Date.now();
    return this.all().filter(c => c.date.getTime() > now).reverse();
  });

  past = computed(() => {
    const now = Date.now();
    return this.all().filter(c => c.date.getTime() <= now);
  });

  next = computed(() => this.upcoming()[0] ?? null);

  public bySlug(slug: string): ConcertView | null {
    return this.all().find(c => c.slug === slug) ?? null;
  }

  /** Charge les concerts (une seule fois, sauf si force = true). */
  public load(force = false): void {
    if ((this._loaded() && !force) || this._loading()) {
      return;
    }

    // Page pré-rendue : on affiche tout de suite les concerts inclus dans la page
    if (!force && !this.isServer && this.transferState.hasKey(CONCERTS_KEY)) {
      const snapshot = this.transferState.get(CONCERTS_KEY, null);
      this.transferState.remove(CONCERTS_KEY);
      if (snapshot && Array.isArray(snapshot.concerts)) {
        this._concerts.set(snapshot.concerts);
        this._loaded.set(true);
        // Pages générées au build : mise à jour discrète si elles datent un peu
        if (Date.now() - snapshot.fetchedAt > STALE_AFTER_MS) {
          this.refreshQuietly();
        }
        return;
      }
    }

    this._loading.set(true);
    this._error.set(null);

    this.request()
      .pipe(
        catchError(() => of(null))
      )
      .subscribe(api => {
        // API en échec au pré-rendu : la page garde l'état « chargement » et le navigateur réessaiera.
        // Sinon « Concert introuvable » (noindex) ou « Pas de concert prévu » seraient figés dans le HTML.
        if (this.isServer && api === null) {
          return;
        }
        if (api === null) {
          this._error.set('Impossible de charger les derniers concerts.');
        }
        const list = Array.isArray(api) ? api : [];
        if (this.isServer) {
          this.transferState.set(CONCERTS_KEY, { fetchedAt: Date.now(), concerts: list });
        }
        this._concerts.set(list);
        this._loaded.set(true);
        this._loading.set(false);
      });
  }

  /** Recharge les concerts de l'API. */
  public getAllConcerts(): void {
    this.load(true);
  }

  public remove(id: number): void {
    this._concerts.update(list => list.filter(c => c.id !== id));
  }

  private request(): Observable<Concert[]> {
    const request = this.concertService.getAll();
    // Le build ne doit pas rester bloqué si l'API est lente
    return this.isServer ? request.pipe(timeout(PRERENDER_API_TIMEOUT)) : request;
  }

  /** Remplace les données pré-rendues par celles de l'API, sans écran de chargement ni message d'erreur. */
  private refreshQuietly(): void {
    this.request()
      .pipe(catchError(() => of(null)))
      .subscribe(api => {
        if (Array.isArray(api)) {
          this._concerts.set(api);
        }
      });
  }
}
