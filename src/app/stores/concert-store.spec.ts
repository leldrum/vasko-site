import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { ConcertStore } from './concert-store';

const API = environment.apiUrl;

function apiConcert(over: Record<string, unknown>) {
  return {
    id: 1, title: 'Concert API', description: ['Texte'], date: '14-02-2099', time: '20:30',
    city: 'Caen', address: '1 rue X', link_maps: 'https://maps.example/x', type: 'SOIREE', medias: [],
    ...over
  };
}

function archiveConcert(over: Record<string, unknown>) {
  return {
    id: 1, nom: 'Archive', lieu: 'Mondeville', date: '2015-06-21T20:30:00', description: 'Souvenir',
    image: null, lienMaps: null, type: 'fete-musique',
    ...over
  };
}

describe('ConcertStore', () => {
  let store: ConcertStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ConcertStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function load(api: unknown[] | 'error', archive: unknown[]): void {
    store.load();
    const apiReq = http.expectOne(`${API}/concerts`);
    if (api === 'error') {
      apiReq.flush('', { status: 500, statusText: 'Erreur' });
    } else {
      apiReq.flush(api);
    }
    http.expectOne('data/concerts.json').flush(archive);
  }

  it('fusionne API et archives, du plus récent au plus ancien', () => {
    load(
      [apiConcert({ id: 1, date: '14-02-2099' }), apiConcert({ id: 2, date: '01-03-2020' })],
      [archiveConcert({ id: 10, date: '2015-06-21T20:30:00' }), archiveConcert({ id: 11, date: '2017-07-15T21:00:00' })]
    );
    expect(store.all().map(c => c.key)).toEqual(['api-1', 'api-2', 'archive-11', 'archive-10']);
    expect(store.loading()).toBeFalse();
    expect(store.error()).toBeNull();
  });

  it('une archive du même jour qu\'un concert de l\'API est remplacée par celui-ci', () => {
    load(
      [apiConcert({ id: 5, date: '21-06-2015', time: '18:00' })],
      [archiveConcert({ id: 10, date: '2015-06-21T20:30:00' }), archiveConcert({ id: 11, date: '2015-06-22T20:30:00' })]
    );
    const keys = store.all().map(c => c.key);
    expect(keys).toEqual(['archive-11', 'api-5']);
  });

  it('ignore les concerts à la date illisible', () => {
    load([apiConcert({ id: 1, date: 'bientôt' })], [archiveConcert({ id: 2, date: '' })]);
    expect(store.all()).toEqual([]);
  });

  it('convertit un concert de l\'API (heure, type, descriptions vides retirées)', () => {
    load([apiConcert({ id: 3, date: '14-02-2099', time: '20:30', description: ['A', '  ', 'B'], type: 'FETE_DE_LA_MUSIQUE', address: '' })], []);
    const c = store.all()[0];
    expect(c.id).toBe(3);
    expect([c.date.getFullYear(), c.date.getMonth(), c.date.getDate(), c.date.getHours(), c.date.getMinutes()]).toEqual([2099, 1, 14, 20, 30]);
    expect(c.descriptions).toEqual(['A', 'B']);
    expect(c.typeLabel).toBe('Fête de la musique');
    expect(c.address).toBeNull();
  });

  it('neutralise un lien Maps dangereux (javascript:)', () => {
    load([apiConcert({ id: 1, link_maps: 'javascript:alert(1)' })], [archiveConcert({ id: 2, lienMaps: 'data:text/html,x' })]);
    expect(store.all().every(c => c.mapsUrl === null)).toBeTrue();
  });

  it('image : miniature du premier média, repli sur l\'URL pleine taille', () => {
    load([
      apiConcert({ id: 1, date: '01-01-2099', medias: [{ url: '/medias/file/a.jpg', thumbnailUrl: '/medias/thumb/a.jpg' }] }),
      apiConcert({ id: 2, date: '02-01-2099', medias: [{ url: '/medias/file/b.mp4', thumbnailUrl: null }] }),
      apiConcert({ id: 3, date: '03-01-2099', medias: [{ url: 'javascript:x', thumbnailUrl: null }] })
    ], []);
    const byId = (id: number) => store.all().find(c => c.id === id)!;
    expect(byId(1).imageUrl).toBe(`${API}/medias/thumb/a.jpg`);
    expect(byId(2).imageUrl).toBe(`${API}/medias/file/b.mp4`);
    expect(byId(3).imageUrl).toBeNull();
  });

  it('archives : libellé de type et image locale "images/concerts/" ignorée', () => {
    load([], [
      archiveConcert({ id: 1, date: '2015-06-21', type: 'festivals', image: 'images/concerts/x.jpg' }),
      archiveConcert({ id: 2, date: '2016-06-21', type: 'prive', image: 'images/autre/y.jpg' })
    ]);
    const [a2, a1] = store.all();
    expect(a1.typeLabel).toBe('Festival');
    expect(a1.imageUrl).toBeNull();
    expect(a2.typeLabel).toBe('Privé');
    expect(a2.imageUrl).toBe('images/autre/y.jpg');
    expect(a1.id).toBeNull();
  });

  it('API en échec : message d\'erreur, archives toujours affichées', () => {
    load('error', [archiveConcert({ id: 1 })]);
    expect(store.error()).toBe('Impossible de charger les derniers concerts.');
    expect(store.all().map(c => c.key)).toEqual(['archive-1']);
    expect(store.loading()).toBeFalse();
  });

  it('sépare concerts à venir (le plus proche d\'abord) et passés', () => {
    load([
      apiConcert({ id: 1, date: '01-01-2099' }),
      apiConcert({ id: 2, date: '01-01-2098' }),
      apiConcert({ id: 3, date: '01-01-2020' })
    ], []);
    expect(store.upcoming().map(c => c.id)).toEqual([2, 1]);
    expect(store.next()?.id).toBe(2);
    expect(store.past().map(c => c.id)).toEqual([3]);
  });

  it('ne recharge pas une seconde fois sans force', () => {
    load([], []);
    store.load();
    http.expectNone(`${API}/concerts`);
    store.load(true);
    http.expectOne(`${API}/concerts`).flush([]);
    http.expectOne('data/concerts.json').flush([]);
  });

  it('remove retire le concert de la liste', () => {
    load([apiConcert({ id: 1 }), apiConcert({ id: 2, date: '01-01-2098' })], []);
    store.remove(1);
    expect(store.all().map(c => c.id)).toEqual([2]);
  });
});
