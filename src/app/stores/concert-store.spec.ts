import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID, TransferState, makeStateKey } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { Concert } from '../models/concert-model';
import { ARCHIVE_CONCERTS } from '../data/concerts-archive';
import { ConcertStore } from './concert-store';

const URL = `${environment.apiUrl}/concerts`;
/** Même clé que le store (pré-rendu -> navigateur). */
const CONCERTS_KEY = makeStateKey<{ fetchedAt: number; concerts: Concert[] }>('vasko-concerts');

function apiConcert(over: Record<string, unknown>): Concert {
  return {
    id: 1, title: 'Concert API', description: ['Texte'], date: '14-02-2099', time: '20:30',
    city: 'Caen', address: '1 rue X', link_maps: 'https://maps.example/x', type: 'SOIREE', medias: [],
    ...over
  } as unknown as Concert;
}

describe('ConcertStore', () => {
  let store: ConcertStore;
  let http: HttpTestingController;
  let transferState: TransferState;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    transferState = TestBed.inject(TransferState);
    store = TestBed.inject(ConcertStore);
  });
  afterEach(() => http.verify());

  const apiIds = () => store.all().filter(c => c.id !== null).map(c => c.id);

  function load(api: unknown[] | 'error'): void {
    store.load();
    const req = http.expectOne(URL);
    if (api === 'error') {
      req.flush('', { status: 500, statusText: 'Erreur' });
    } else {
      req.flush(api);
    }
  }

  it('avant chargement : seulement les archives, sans requête', () => {
    expect(store.loaded()).toBeFalse();
    expect(store.all().length).toBe(ARCHIVE_CONCERTS.length);
    expect(store.all().every(c => c.key.startsWith('archive-'))).toBeTrue();
    http.expectNone(URL);
  });

  it('fusionne les concerts de l\'API avec les archives', () => {
    load([apiConcert({ id: 1, date: '14-02-2099' })]);
    expect(store.loaded()).toBeTrue();
    expect(store.loading()).toBeFalse();
    expect(store.error()).toBeNull();
    expect(store.all()[0].key).toBe('api-1');
    expect(store.all().length).toBe(ARCHIVE_CONCERTS.length + 1);
  });

  it('un concert de l\'API le jour d\'une archive la remplace', () => {
    // Archive du 21/06/2015 (Lycée Jules Verne)
    load([apiConcert({ id: 7, date: '21-06-2015', time: '18:00' })]);
    expect(store.all().length).toBe(ARCHIVE_CONCERTS.length);
    expect(store.all().some(c => c.key === 'archive-1')).toBeFalse();
    expect(store.all().some(c => c.key === 'api-7')).toBeTrue();
  });

  it('ignore les concerts de l\'API à la date illisible', () => {
    load([apiConcert({ id: 1, date: 'bientôt' })]);
    expect(apiIds()).toEqual([]);
  });

  it('API en échec : message d\'erreur, archives toujours affichées', () => {
    load('error');
    expect(store.error()).toBe('Impossible de charger les derniers concerts.');
    expect(store.loading()).toBeFalse();
    expect(store.all().length).toBe(ARCHIVE_CONCERTS.length);
  });

  it('sépare concerts à venir (le plus proche d\'abord) et passés', () => {
    load([
      apiConcert({ id: 1, date: '01-01-2099' }),
      apiConcert({ id: 2, date: '01-01-2098' }),
      apiConcert({ id: 3, date: '01-01-2020' })
    ]);
    expect(store.upcoming().map(c => c.id)).toEqual([2, 1]);
    expect(store.next()?.id).toBe(2);
    expect(store.past().some(c => c.id === 3)).toBeTrue();
    expect(store.past().every(c => c.date.getTime() <= Date.now())).toBeTrue();
  });

  it('miniature du premier média en vignette', () => {
    load([apiConcert({ id: 1, medias: [{ url: '/medias/file/a.jpg', thumbnailUrl: '/medias/thumb/a.jpg', mimeType: 'image/jpeg' }] })]);
    expect(store.all()[0].imageUrl).toBe(`${environment.apiUrl}/medias/thumb/a.jpg`);
  });

  it('bySlug retrouve un concert, null sinon', () => {
    load([apiConcert({ id: 1, title: 'Soirée au BacBam', date: '14-02-2099' })]);
    const slug = store.all()[0].slug;
    expect(store.bySlug(slug)?.id).toBe(1);
    expect(store.bySlug('inconnu')).toBeNull();
  });

  it('ne recharge pas une seconde fois sans force', () => {
    load([]);
    store.load();
    http.expectNone(URL);
    store.getAllConcerts();
    http.expectOne(URL).flush([apiConcert({ id: 9 })]);
    expect(apiIds()).toEqual([9]);
  });

  it('remove retire le concert de la liste', () => {
    load([apiConcert({ id: 1 }), apiConcert({ id: 2, date: '01-01-2098' })]);
    store.remove(1);
    expect(apiIds()).toEqual([2]);
  });

  describe('données pré-rendues (TransferState)', () => {
    it('réutilise les concerts de la page sans appeler l\'API s\'ils sont récents', () => {
      transferState.set(CONCERTS_KEY, { fetchedAt: Date.now(), concerts: [apiConcert({ id: 4 })] });
      store.load();
      http.expectNone(URL);
      expect(store.loaded()).toBeTrue();
      expect(store.loading()).toBeFalse();
      expect(apiIds()).toEqual([4]);
      // Données consommées une seule fois
      expect(transferState.hasKey(CONCERTS_KEY)).toBeFalse();
    });

    it('données anciennes : affichées puis rafraîchies discrètement', () => {
      transferState.set(CONCERTS_KEY, { fetchedAt: Date.now() - 10 * 60_000, concerts: [apiConcert({ id: 4 })] });
      store.load();
      expect(apiIds()).toEqual([4]);
      expect(store.loading()).toBeFalse();
      http.expectOne(URL).flush([apiConcert({ id: 5 })]);
      expect(apiIds()).toEqual([5]);
    });

    it('rafraîchissement en échec : données pré-rendues conservées, pas de message', () => {
      transferState.set(CONCERTS_KEY, { fetchedAt: 0, concerts: [apiConcert({ id: 4 })] });
      store.load();
      http.expectOne(URL).flush('', { status: 503, statusText: 'Indisponible' });
      expect(apiIds()).toEqual([4]);
      expect(store.error()).toBeNull();
    });

    it('force = true ignore les données pré-rendues', () => {
      transferState.set(CONCERTS_KEY, { fetchedAt: Date.now(), concerts: [apiConcert({ id: 4 })] });
      store.load(true);
      http.expectOne(URL).flush([apiConcert({ id: 6 })]);
      expect(apiIds()).toEqual([6]);
    });
  });

  describe('pré-rendu (build)', () => {
    beforeEach(() => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting(), { provide: PLATFORM_ID, useValue: 'server' }]
      });
      http = TestBed.inject(HttpTestingController);
      transferState = TestBed.inject(TransferState);
      store = TestBed.inject(ConcertStore);
    });

    it('transmet les concerts au navigateur', () => {
      load([apiConcert({ id: 4 })]);
      expect(store.loaded()).toBeTrue();
      expect(transferState.get(CONCERTS_KEY, null)?.concerts.map(c => c.id)).toEqual([4]);
    });

    it('API en échec : reste en chargement (pas de « Concert introuvable » figé), rien n\'est transmis', () => {
      load('error');
      expect(store.loaded()).toBeFalse();
      expect(store.loading()).toBeTrue();
      expect(store.error()).toBeNull();
      expect(transferState.hasKey(CONCERTS_KEY)).toBeFalse();
    });
  });
});
