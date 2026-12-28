import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { componentTestProviders } from '../../../testing/test-providers';
import { ConcertDetail } from './concert-detail';

const media = (id: number, mimeType: string) => ({
  id, url: `/medias/file/${id}`, thumbnailUrl: null, description: `média ${id}`, mimeType, uploadedAt: '2026-01-01T10:00:00'
});

describe('ConcertDetail', () => {
  function render(medias: unknown[]): HTMLElement {
    TestBed.configureTestingModule({ imports: [ConcertDetail], providers: componentTestProviders() });
    const fixture = TestBed.createComponent(ConcertDetail);
    fixture.componentRef.setInput('slug', '2020-09-26-soiree');
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/concerts`).flush([{
      id: 2, title: 'Soirée', description: [], date: '26-09-2020', time: '20:00', city: 'Moult',
      address: '', link_maps: '', type: 'SOIREE', medias
    }]);
    fixture.detectChanges();
    return fixture.nativeElement;
  }
  const title = (page: HTMLElement) => page.querySelector('.medias h2')?.textContent;

  it('affiche les vidéos d\'un concert sans photo', () => {
    const page = render([media(1, 'video/quicktime')]);
    expect(title(page)).toBe('Vidéos');
    expect(page.querySelectorAll('.tile video').length).toBe(1);
  });

  it('affiche ensemble photos et vidéos', () => {
    const page = render([media(1, 'video/mp4'), media(2, 'image/jpeg')]);
    expect(title(page)).toBe('Photos et vidéos');
    expect([...page.querySelectorAll<HTMLElement>('.tile [data-id]')].map(e => e.dataset['id'])).toEqual(['2', '1']);
  });

  it('n\'affiche pas la section sans photo ni vidéo', () => {
    expect(title(render([media(1, 'audio/mpeg')]))).toBeUndefined();
  });
});
