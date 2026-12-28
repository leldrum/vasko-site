import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { componentTestProviders } from '../../../testing/test-providers';

import { Galerie } from './galerie';

const TELETHON = { id: 5, title: 'Téléthon de Moult', date: '05-12-2025', time: '20:30', city: 'Moult' };
const CAEN = { id: 1, title: 'Fête de la musique à Caen', date: '21-06-2026', time: '19:00', city: 'Caen' };

function media(id: number, over: Record<string, unknown> = {}) {
  return {
    id, url: `/medias/file/${id}.jpg`, thumbnailUrl: null, description: `média ${id}`, mimeType: 'image/jpeg',
    type: 'PICTURE', uploadedAt: '2026-01-01T10:00:00', concert: TELETHON, rehearsal: null,
    ...over
  };
}
const video = (id: number, over: Record<string, unknown> = {}) => media(id, { mimeType: 'video/mp4', type: 'VIDEO', ...over });

describe('Galerie', () => {
  let component: Galerie;
  let fixture: ComponentFixture<Galerie>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Galerie],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Galerie);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  function load(list: unknown[]): void {
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/medias`).flush(list);
    fixture.detectChanges();
  }
  const titles = () => [...page.querySelectorAll('.album h2')].map(h => h.textContent!.trim());
  const ids = () => [...page.querySelectorAll<HTMLElement>('.tile [data-id]')].map(e => Number(e.dataset['id']));

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });

  it('regroupe par concert, du plus récent au plus ancien, photos avant vidéos', () => {
    load([video(1), media(2), video(3, { concert: CAEN }), media(4, { concert: null })]);
    expect(titles()).toEqual(['Fête de la musique à Caen', 'Téléthon de Moult', 'Autres photos et vidéos']);
    expect(ids()).toEqual([3, 2, 1, 4]);
    expect(page.querySelectorAll('.album-header')[1].textContent).toContain('1 photo, 1 vidéo');
  });

  it('les filtres masquent les albums sans média correspondant', () => {
    load([media(1), video(2, { concert: CAEN })]);
    component['setFilter']('image');
    fixture.detectChanges();
    expect(titles()).toEqual(['Téléthon de Moult']);
    expect(ids()).toEqual([1]);
  });

  it('chaque tuile ouvre son propre média dans la visionneuse', () => {
    load([video(1), media(2), video(3, { concert: CAEN })]);
    for (const tile of component['albums']().flatMap(a => a.tiles)) {
      expect(component['items']()[tile.index].id).toBe(tile.media.id);
    }
  });

  it('une légende répétée n\'apparaît pas sur les tuiles', () => {
    load([media(1, { description: 'Téléthon' }), media(2, { description: 'Téléthon' }), media(3, { description: 'Albachiara' })]);
    const captions = [...page.querySelectorAll('.tile-caption')].map(c => c.textContent!.trim());
    expect(captions).toEqual(['Albachiara']);
  });
});
