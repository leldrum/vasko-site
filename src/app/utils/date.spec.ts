import { countdown, parseDate, toApiDate, toIsoDate } from './date';

/** Compare une Date aux composantes locales attendues. */
function expectLocal(d: Date | null, y: number, m: number, day: number, h = 0, min = 0): void {
  expect(d).not.toBeNull();
  expect([d!.getFullYear(), d!.getMonth() + 1, d!.getDate(), d!.getHours(), d!.getMinutes()])
    .toEqual([y, m, day, h, min]);
}

describe('utils/date', () => {
  describe('parseDate', () => {
    it('lit le format ISO yyyy-MM-dd en date locale (sans décalage UTC)', () => {
      expectLocal(parseDate('2026-09-26'), 2026, 9, 26);
    });

    it('lit le format français dd-MM-yyyy renvoyé par l\'API', () => {
      expectLocal(parseDate('26-09-2026'), 2026, 9, 26);
    });

    it('lit le format dd/MM/yyyy', () => {
      expectLocal(parseDate('05/01/2027'), 2027, 1, 5);
    });

    it('accepte jour et mois sur un chiffre', () => {
      expectLocal(parseDate('2026-9-6'), 2026, 9, 6);
      expectLocal(parseDate('6-9-2026'), 2026, 9, 6);
    });

    it('lit un tableau [année, mois, jour] (mois de 1 à 12)', () => {
      expectLocal(parseDate([2026, 9, 26]), 2026, 9, 26);
      expectLocal(parseDate(['2026', '12', '31']), 2026, 12, 31);
    });

    it('applique une heure "HH:mm"', () => {
      expectLocal(parseDate('26-09-2026', '20:30'), 2026, 9, 26, 20, 30);
    });

    it('applique une heure "HH:mm:ss" et le format "21h15"', () => {
      expectLocal(parseDate('2026-09-26', '20:30:00'), 2026, 9, 26, 20, 30);
      expectLocal(parseDate('2026-09-26', '21h15'), 2026, 9, 26, 21, 15);
    });

    it('applique une heure sous forme de tableau [h, min]', () => {
      expectLocal(parseDate([2026, 9, 26], [8, 5]), 2026, 9, 26, 8, 5);
    });

    it('reprend l\'heure incluse dans une date ISO complète', () => {
      expectLocal(parseDate('2026-09-26T18:45:00'), 2026, 9, 26, 18, 45);
    });

    it('privilégie l\'heure fournie explicitement à celle de la date ISO', () => {
      expectLocal(parseDate('2026-09-26T18:45:00', '21:00'), 2026, 9, 26, 21, 0);
    });

    it('met minuit si l\'heure est absente ou illisible', () => {
      expectLocal(parseDate('2026-09-26', 'bientôt'), 2026, 9, 26, 0, 0);
      expectLocal(parseDate('2026-09-26', null), 2026, 9, 26, 0, 0);
    });

    it('renvoie null pour une entrée illisible', () => {
      expect(parseDate('demain')).toBeNull();
      expect(parseDate('')).toBeNull();
      expect(parseDate('26/09/26')).toBeNull();
      expect(parseDate(null)).toBeNull();
      expect(parseDate(undefined)).toBeNull();
      expect(parseDate(20260926)).toBeNull();
      expect(parseDate({ y: 2026 })).toBeNull();
    });

    it('renvoie null pour un tableau incomplet ou non numérique', () => {
      expect(parseDate([2026, 9])).toBeNull();
      expect(parseDate(['a', 'b', 'c'])).toBeNull();
    });
  });

  describe('countdown', () => {
    const now = new Date(2026, 0, 1, 12, 0, 0);

    it('formate jours, heures, minutes et secondes sur deux chiffres', () => {
      const target = new Date(now.getTime() + ((12 * 24 + 4) * 3600 + 5 * 60 + 9) * 1000);
      expect(countdown(target, now)).toBe('12j 04:05:09');
    });

    it('affiche 00j 00:00:00 quand la date est passée (jamais négatif)', () => {
      expect(countdown(new Date(now.getTime() - 60_000), now)).toBe('00j 00:00:00');
      expect(countdown(now, now)).toBe('00j 00:00:00');
    });

    it('tronque les millisecondes sans arrondir à la seconde supérieure', () => {
      expect(countdown(new Date(now.getTime() + 59_999), now)).toBe('00j 00:00:59');
    });

    it('dépasse 99 jours sans perdre de chiffres', () => {
      expect(countdown(new Date(now.getTime() + 120 * 86_400_000), now)).toBe('120j 00:00:00');
    });
  });

  describe('toIsoDate / toApiDate', () => {
    const date = new Date(2027, 1, 4, 23, 59);

    it('toIsoDate produit yyyy-MM-dd avec zéros', () => {
      expect(toIsoDate(date)).toBe('2027-02-04');
    });

    it('toApiDate produit dd-MM-yyyy avec zéros', () => {
      expect(toApiDate(date)).toBe('04-02-2027');
    });

    it('renvoient null sans date', () => {
      expect(toIsoDate(null)).toBeNull();
      expect(toIsoDate(undefined)).toBeNull();
      expect(toApiDate(null)).toBeNull();
      expect(toApiDate(undefined)).toBeNull();
    });

    it('sont relus à l\'identique par parseDate (aller-retour)', () => {
      expectLocal(parseDate(toIsoDate(date)), 2027, 2, 4);
      expectLocal(parseDate(toApiDate(date)), 2027, 2, 4);
    });
  });

  describe('dates impossibles', () => {
    it('refuse un jour qui n\'existe pas dans le mois', () => {
      expect(parseDate('31-02-2026')).toBeNull();
      expect(parseDate('2026-02-29')).toBeNull();
    });

    it('accepte le 29 février d\'une année bissextile', () => {
      expect(parseDate('2028-02-29')).toEqual(new Date(2028, 1, 29));
    });

    it('refuse un mois ou une heure hors limites', () => {
      expect(parseDate('2026-13-45')).toBeNull();
      expect(parseDate('2026-06-21', '25:00')).toBeNull();
    });
  });
});
