import { ConcertView } from './concerts';
import { icsContent } from './event-links';

describe('icsContent', () => {
  const concert: ConcertView = {
    key: 'api-1',
    slug: '2027-02-14-soiree',
    id: 1,
    title: 'Soirée, live',
    city: 'Caen',
    address: '1 rue du Port',
    date: new Date(2027, 1, 14, 20, 30),
    descriptions: [],
    mapsUrl: null,
    typeLabel: 'Soirée',
    imageUrl: null,
    photos: [],
    medias: []
  };

  it("donne l'heure de Paris et un rappel la veille", () => {
    const lines = icsContent(concert, 'https://vasko-music.fr/concert/x').split('\r\n');
    expect(lines).toContain('DTSTART;TZID=Europe/Paris:20270214T203000');
    expect(lines).toContain('SUMMARY:VASKO - Soirée\\, live');
    const alarm = lines.slice(lines.indexOf('BEGIN:VALARM'), lines.indexOf('END:VALARM') + 1);
    expect(alarm).toEqual([
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Demain : VASKO - Soirée\\, live',
      'TRIGGER:-P1D',
      'END:VALARM'
    ]);
  });
});
