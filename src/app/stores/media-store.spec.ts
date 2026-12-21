import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { MediaStore } from './media-store';

const API = environment.apiUrl;

function media(over: Record<string, unknown>) {
  return {
    id: 1, url: '/medias/file/a.jpg', thumbnailUrl: null, description: 'd', mimeType: 'image/jpeg',
    type: 'PICTURE', uploadedAt: '2026-01-01T10:00:00', concert_id: null, rehearsal_id: null,
    ...over
  };
}

describe('MediaStore', () => {
  let store: MediaStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(MediaStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function load(list: unknown[]): void {
    store.load();
    http.expectOne(`${API}/medias`).flush(list);
  }

  it('nature du média : mimeType d\'abord, puis type', () => {
    load([
      media({ id: 1, mimeType: 'video/mp4', type: 'PICTURE' }),
      media({ id: 2, mimeType: 'audio/mpeg' }),
      media({ id: 3, mimeType: null, type: 'vidéo' }),
      media({ id: 4, mimeType: null, type: 'audio' }),
      media({ id: 5, mimeType: 'image/png' })
    ]);
    const kind = (id: number) => store.views().find(m => m.id === id)!.kind;
    expect([kind(1), kind(2), kind(3), kind(4), kind(5)]).toEqual(['video', 'audio', 'video', 'audio', 'image']);
    expect(store.images().map(m => m.id)).toEqual([5]);
  });

  it('origine : concert, répétition ou autre (ids ou objets)', () => {
    load([
      media({ id: 1, concert_id: 3 }),
      media({ id: 2, concert: { id: 3 } }),
      media({ id: 3, rehearsal_id: 8 }),
      media({ id: 4, rehearsal: { id: 8 } }),
      media({ id: 5 })
    ]);
    const origin = (id: number) => store.views().find(m => m.id === id)!.origin;
    expect([origin(1), origin(2), origin(3), origin(4), origin(5)]).toEqual(['concert', 'concert', 'repetition', 'repetition', 'autre']);
  });

  it('miniature pour la grille, fichier pleine taille pour la visionneuse', () => {
    load([
      media({ id: 1, url: '/medias/file/a.jpg', thumbnailUrl: '/medias/thumb/a.jpg' }),
      media({ id: 2, url: '/medias/file/b.mp4', thumbnailUrl: null, mimeType: 'video/mp4' })
    ]);
    const a = store.views().find(m => m.id === 1)!;
    const b = store.views().find(m => m.id === 2)!;
    expect(a.url).toBe(`${API}/medias/file/a.jpg`);
    expect(a.thumbUrl).toBe(`${API}/medias/thumb/a.jpg`);
    expect(b.thumbUrl).toBe(b.url);
  });

  it('une miniature dangereuse retombe sur le fichier pleine taille', () => {
    load([media({ id: 1, thumbnailUrl: 'javascript:alert(1)' })]);
    expect(store.views()[0].thumbUrl).toBe(`${API}/medias/file/a.jpg`);
  });

  it('écarte les médias sans URL valide', () => {
    load([media({ id: 1, url: null }), media({ id: 2, url: 'javascript:x' }), media({ id: 3, url: '//evil/x.jpg' }), media({ id: 4 })]);
    expect(store.views().map(m => m.id)).toEqual([4]);
  });

  it('trie du plus récent au plus ancien, puis par id décroissant', () => {
    load([
      media({ id: 1, uploadedAt: '2026-01-01T10:00:00' }),
      media({ id: 2, uploadedAt: '2026-03-01T10:00:00' }),
      media({ id: 3, uploadedAt: '2026-01-01T10:00:00' }),
      media({ id: 4, uploadedAt: null })
    ]);
    expect(store.views().map(m => m.id)).toEqual([2, 3, 1, 4]);
  });

  it('description absente : chaîne vide', () => {
    load([media({ id: 1, description: null })]);
    expect(store.views()[0].description).toBe('');
  });

  it('échec de chargement : message d\'erreur et chargement terminé', () => {
    store.load();
    http.expectOne(`${API}/medias`).flush('', { status: 500, statusText: 'Erreur' });
    expect(store.error()).toBe('Impossible de charger les médias pour le moment.');
    expect(store.loading()).toBeFalse();
    expect(store.views()).toEqual([]);
  });
});
