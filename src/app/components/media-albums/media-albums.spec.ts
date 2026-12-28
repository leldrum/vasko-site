import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';
import { MediaKind, MediaView } from '../../utils/medias';
import { MediaAlbums } from './media-albums';

const media = (id: number, kind: MediaKind): MediaView => ({
  id, kind, url: `/medias/file/${id}`, thumbUrl: `/medias/thumb/${id}`, description: `média ${id}`,
  origin: 'concert', event: null, uploadedAt: '2026-01-01T10:00:00'
});

describe('MediaAlbums', () => {
  let fixture: ComponentFixture<MediaAlbums>;
  let component: MediaAlbums;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MediaAlbums], providers: componentTestProviders() });
    fixture = TestBed.createComponent(MediaAlbums);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('groups', [
      { key: 'a', event: null, medias: [media(1, 'video'), media(2, 'image')] },
      { key: 'b', event: null, medias: [media(3, 'video')] }
    ]);
    fixture.detectChanges();
  });

  it('chaque tuile ouvre son propre média dans la visionneuse', () => {
    const tiles = component['albums']().flatMap(a => a.tiles);
    expect(tiles.length).toBe(3);
    for (const tile of tiles) {
      expect(component['items']()[tile.index].id).toBe(tile.media.id);
    }
  });

  it('les en-têtes peuvent être masqués', () => {
    expect(fixture.nativeElement.querySelectorAll('.album-header').length).toBe(2);
    fixture.componentRef.setInput('showHeaders', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.album-header').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('.tile').length).toBe(3);
  });
});
