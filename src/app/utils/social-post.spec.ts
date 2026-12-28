import { ConcertView } from './concerts';
import { atCity, buildCaption, defaultContent, kindsFor, postDate, reminder } from './social-post';
import { coverRect, wrapText } from './social-image';

const NOW = new Date(2027, 1, 10, 12, 0);
const URL_PAGE = 'https://vasko-music.fr/concert/2027-02-14-soiree-rock';

function concert(over: Partial<ConcertView> = {}): ConcertView {
  return {
    key: 'api-1', slug: '2027-02-14-soiree-rock', id: 1, title: 'Soirée rock', city: 'Pont-Audemer', address: '1 rue X',
    date: new Date(2027, 1, 14, 20, 30), descriptions: ['avec Oldback'], mapsUrl: null, typeLabel: 'Soirée', imageUrl: null, photos: [], medias: [],
    ...over
  };
}

describe('publications Instagram et Facebook', () => {
  it('propose une annonce avant le concert, un remerciement après', () => {
    expect(kindsFor(concert(), NOW)).toEqual(['annonce', 'rappel']);
    expect(kindsFor(concert({ date: new Date(2027, 1, 9) }), NOW)).toEqual(['merci']);
    expect(kindsFor(null, NOW)).toEqual(['libre']);
  });

  it('écrit la date : heure si connue, année seulement si différente', () => {
    expect(postDate(new Date(2027, 1, 14, 20, 30), true, NOW)).toBe('Dimanche 14 février à 20h30');
    expect(postDate(new Date(2027, 1, 14, 20, 0), true, NOW)).toBe('Dimanche 14 février à 20h');
    expect(postDate(new Date(2027, 1, 14), true, NOW)).toBe('Dimanche 14 février');
    expect(postDate(new Date(2026, 8, 26, 20, 0), false, NOW)).toBe('Samedi 26 septembre 2026');
  });

  it('compte les jours du rappel en jours calendaires, changement d\'heure compris', () => {
    expect(reminder(new Date(2027, 1, 10, 20, 30), NOW)).toBe("C'est ce soir");
    expect(reminder(new Date(2027, 1, 10, 15, 0), NOW)).toBe("C'est aujourd'hui");
    expect(reminder(new Date(2027, 1, 11, 0, 30), new Date(2027, 1, 10, 23, 50))).toBe("C'est demain");
    expect(reminder(new Date(2027, 2, 29, 20, 0), new Date(2027, 2, 26, 21, 0))).toBe('Dans 3 jours');
  });

  it('accorde la préposition avec la ville', () => {
    expect(atCity('Caen')).toBe('à Caen');
    expect(atCity('Le Havre')).toBe('au Havre');
    expect(atCity('Les Andelys')).toBe('aux Andelys');
    expect(atCity('Lessay')).toBe('à Lessay');
  });

  it('Instagram : adresse courte et mots-clés ; Facebook : lien du concert, sans mots-clés', () => {
    const c = concert();
    const content = defaultContent('annonce', c, NOW);
    const insta = buildCaption('instagram', 'annonce', content, c, URL_PAGE);
    expect(insta).toContain('VASKO en concert à Pont-Audemer !');
    expect(insta).toContain('📅 Dimanche 14 février à 20h30\n📍 1 rue X, Pont-Audemer');
    expect(insta).toContain('Avec Oldback');
    expect(insta).toContain('#pontaudemer');
    expect(insta).not.toContain(URL_PAGE);

    const facebook = buildCaption('facebook', 'annonce', content, c, URL_PAGE);
    expect(facebook).toContain(URL_PAGE);
    expect(facebook).not.toContain('#');
  });

  it('le remerciement ne reprend pas la description écrite avant le concert', () => {
    const c = concert({ date: new Date(2027, 1, 7, 20, 0) });
    const text = buildCaption('facebook', 'merci', defaultContent('merci', c, NOW), c, URL_PAGE);
    expect(text).toContain('Merci Pont-Audemer !\n\nSoirée rock, dimanche 7 février');
    expect(text).not.toContain('Oldback');
  });

  it('découpe le titre sans isoler la ponctuation', () => {
    const measure = (s: string) => s.length;
    expect(wrapText('Fête de la musique', 10, measure)).toEqual(['Fête de la', 'musique']);
    expect(wrapText('Merci Moult !', 11, measure)).toEqual(['Merci Moult !']);
    expect(wrapText('  ', 10, measure)).toEqual([]);
  });

  it('recadre la photo sans la déformer', () => {
    const r = coverRect(2000, 1000, 1000, 1000, 1);
    expect(r).toEqual({ sx: 1000, sy: 0, sw: 1000, sh: 1000 });
  });
});
