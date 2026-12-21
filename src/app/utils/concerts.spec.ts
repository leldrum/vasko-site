import { environment } from '../../environments/environment';
import { Concert } from '../models/concert-model';
import { ArchiveConcert } from '../data/concerts-archive';
import { buildConcertViews } from './concerts';

const API = environment.apiUrl;

function apiConcert(over: Record<string, unknown>): Concert {
  return {
    id: 1, title: 'Concert API', description: ['Texte'], date: '14-02-2099', time: '20:30',
    city: 'Caen', address: '1 rue X', link_maps: 'https://maps.example/x', type: 'SOIREE', medias: [],
    ...over
  } as unknown as Concert;
}

function archive(over: Partial<ArchiveConcert>): ArchiveConcert {
  return {
    id: 1, nom: 'Archive', lieu: 'Mondeville', date: '2015-06-21T20:30:00', description: 'Souvenir',
    image: null, lienMaps: null, type: 'fete-musique',
    ...over
  };
}

describe('buildConcertViews (fusion API + archives)', () => {
  it('fusionne API et archives, du plus récent au plus ancien', () => {
    const views = buildConcertViews(
      [apiConcert({ id: 1, date: '14-02-2099' }), apiConcert({ id: 2, date: '01-03-2020' })],
      [archive({ id: 10, date: '2015-06-21T20:30:00' }), archive({ id: 11, date: '2017-07-15T21:00:00' })]
    );
    expect(views.map(c => c.key)).toEqual(['api-1', 'api-2', 'archive-11', 'archive-10']);
  });

  it('une archive du même jour qu\'un concert de l\'API est remplacée par celui-ci', () => {
    const views = buildConcertViews(
      [apiConcert({ id: 5, date: '21-06-2015', time: '18:00' })],
      [archive({ id: 10, date: '2015-06-21T20:30:00' }), archive({ id: 11, date: '2015-06-22T20:30:00' })]
    );
    expect(views.map(c => c.key)).toEqual(['archive-11', 'api-5']);
  });

  it('ignore les dates illisibles et les concerts de l\'API sans titre', () => {
    const views = buildConcertViews(
      [apiConcert({ id: 1, date: 'bientôt' }), apiConcert({ id: 2, title: '' }), apiConcert({ id: 3, date: '31-02-2099' })],
      [archive({ id: 4, date: '' })]
    );
    expect(views).toEqual([]);
  });

  it('convertit un concert de l\'API (heure, type, descriptions vides retirées)', () => {
    const [c] = buildConcertViews(
      [apiConcert({ id: 3, date: '14-02-2099', time: '20:30', description: ['A', '  ', 'B'], type: 'FETE_DE_LA_MUSIQUE', address: '' })],
      []
    );
    expect(c.id).toBe(3);
    expect([c.date.getFullYear(), c.date.getMonth(), c.date.getDate(), c.date.getHours(), c.date.getMinutes()]).toEqual([2099, 1, 14, 20, 30]);
    expect(c.descriptions).toEqual(['A', 'B']);
    expect(c.typeLabel).toBe('Fête de la musique');
    expect(c.address).toBeNull();
  });

  it('neutralise un lien Maps dangereux (javascript:, data:)', () => {
    const views = buildConcertViews(
      [apiConcert({ id: 1, link_maps: 'javascript:alert(1)' })],
      [archive({ id: 2, lienMaps: 'data:text/html,x' })]
    );
    expect(views.length).toBe(2);
    expect(views.every(c => c.mapsUrl === null)).toBeTrue();
  });

  it('image : miniature de la première photo, repli sur le fichier, vidéos et URL dangereuses ignorées', () => {
    const views = buildConcertViews([
      apiConcert({ id: 1, date: '01-01-2099', medias: [{ url: '/medias/file/a.jpg', thumbnailUrl: '/medias/thumb/a.jpg', mimeType: 'image/jpeg' }] }),
      apiConcert({ id: 2, date: '02-01-2099', medias: [{ url: '/medias/file/b.jpg', thumbnailUrl: null, mimeType: 'image/jpeg' }] }),
      apiConcert({ id: 3, date: '03-01-2099', medias: [{ url: '/medias/file/c.mp4', thumbnailUrl: null, mimeType: 'video/mp4' }] }),
      apiConcert({ id: 4, date: '04-01-2099', medias: [{ url: 'javascript:x', thumbnailUrl: null }] })
    ], []);
    const byId = (id: number) => views.find(c => c.id === id)!;
    expect(byId(1).imageUrl).toBe(`${API}/medias/thumb/a.jpg`);
    expect(byId(1).photos[0].url).toBe(`${API}/medias/file/a.jpg`);
    expect(byId(2).imageUrl).toBe(`${API}/medias/file/b.jpg`);
    expect(byId(3).imageUrl).toBeNull();
    expect(byId(3).photos).toEqual([]);
    expect(byId(4).imageUrl).toBeNull();
  });

  it('archives : libellé de type, pas d\'id, image locale "images/concerts/" ignorée', () => {
    const [a2, a1] = buildConcertViews([], [
      archive({ id: 1, date: '2015-06-21', type: 'festivals', image: 'images/concerts/x.jpg' }),
      archive({ id: 2, date: '2016-06-21', type: 'prive', image: 'images/autre/y.jpg' })
    ]);
    expect(a1.typeLabel).toBe('Festival');
    expect(a1.imageUrl).toBeNull();
    expect(a1.id).toBeNull();
    expect(a2.typeLabel).toBe('Privé');
    expect(a2.imageUrl).toBe('images/autre/y.jpg');
  });

  it('slugs uniques même pour deux concerts de même titre le même jour', () => {
    const views = buildConcertViews(
      [apiConcert({ id: 1, title: 'Soirée', date: '14-02-2099', time: '18:00' }), apiConcert({ id: 2, title: 'Soirée', date: '14-02-2099', time: '22:00' })],
      []
    );
    const slugs = views.map(c => c.slug);
    expect(new Set(slugs).size).toBe(2);
    expect(slugs.every(s => s.startsWith('2099-02-14-'))).toBeTrue();
  });
});
