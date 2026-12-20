import { Injectable, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { of, timeout } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ConcertService } from '../services/concert-service';
import { Concert } from '../models/concert-model';
import { ARCHIVE_CONCERTS } from '../data/concerts-archive';
import { ConcertView, buildConcertViews } from '../utils/concerts';

export type { ConcertView } from '../utils/concerts';

/** Délai max d'attente de l'API pendant le rendu serveur. */
const SERVER_API_TIMEOUT = 3000;
/** Concerts chargés par le serveur, transmis au navigateur (évite un 2e appel). */
const CONCERTS_KEY = makeStateKey<Concert[]>('vasko-concerts');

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
    // Données déjà rendues par le serveur : on les réutilise telles quelles
    if (!force && !this.isServer && this.transferState.hasKey(CONCERTS_KEY)) {
      this._concerts.set(this.transferState.get(CONCERTS_KEY, []));
      this.transferState.remove(CONCERTS_KEY);
      this._loaded.set(true);
      return;
    }

    this._loading.set(true);
    this._error.set(null);

    let request = this.concertService.getAll();
    if (this.isServer) {
      // Le rendu serveur ne doit pas rester bloqué si l'API est lente
      request = request.pipe(timeout(SERVER_API_TIMEOUT));
    }

    request
      .pipe(
        catchError(() => {
          this._error.set('Impossible de charger les derniers concerts.');
          return of<Concert[]>([]);
        })
      )
      .subscribe(api => {
        const list = Array.isArray(api) ? api : [];
        if (this.isServer && !this._error()) {
          this.transferState.set(CONCERTS_KEY, list);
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
}
