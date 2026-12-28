import { ConcertView } from './concerts';
import { isoDay } from './slug';

/** Durée affichée dans les agendas (le site ne connaît que l'heure de début). */
const DEFAULT_DURATION_H = 3;

const pad = (n: number) => String(n).padStart(2, '0');

/** Date "locale Paris" au format iCalendar / Google : 20270214T203000 */
function compact(date: Date): string {
  return `${isoDay(date).replace(/-/g, '')}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function endOf(c: ConcertView): Date {
  return new Date(c.date.getTime() + DEFAULT_DURATION_H * 3_600_000);
}

export function locationOf(c: ConcertView): string {
  return [c.address, c.city].filter(Boolean).join(', ');
}

export function googleCalendarUrl(c: ConcertView, pageUrl: string): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `VASKO - ${c.title}`,
    dates: `${compact(c.date)}/${compact(endOf(c))}`,
    ctz: 'Europe/Paris',
    details: [...c.descriptions, pageUrl].join('\n'),
    location: locationOf(c)
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fichier .ics (Apple Calendrier, Outlook, Thunderbird...). */
export function icsContent(c: ConcertView, pageUrl: string): string {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VASKO//Concerts//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Paris',
    'BEGIN:DAYLIGHT',
    'TZOFFSETFROM:+0100',
    'TZOFFSETTO:+0200',
    'TZNAME:CEST',
    'DTSTART:19700329T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    'END:DAYLIGHT',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100',
    'TZNAME:CET',
    'DTSTART:19701025T030000',
    'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${c.slug}@vasko-music.fr`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Paris:${compact(c.date)}`,
    `DTEND;TZID=Europe/Paris:${compact(endOf(c))}`,
    `SUMMARY:${icsEscape(`VASKO - ${c.title}`)}`,
    `DESCRIPTION:${icsEscape([...c.descriptions, pageUrl].join('\n'))}`,
    `LOCATION:${icsEscape(locationOf(c))}`,
    `URL:${pageUrl}`,
    // Rappel la veille
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(`Demain : VASKO - ${c.title}`)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

/** Événement au format schema.org (résultats enrichis Google). */
export function eventJsonLd(c: ConcertView, pageUrl: string, band: object, isoStart: string, isoEnd: string): object {
  return {
    '@type': 'MusicEvent',
    name: `VASKO - ${c.title}`,
    url: pageUrl,
    startDate: isoStart,
    endDate: isoEnd,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    description: c.descriptions.join(' ') || `Concert de VASKO, tribute à Vasco Rossi, à ${c.city}.`,
    image: c.photos.length ? c.photos.map(p => p.url) : undefined,
    location: {
      '@type': 'Place',
      name: c.address || c.city,
      address: {
        '@type': 'PostalAddress',
        streetAddress: c.address ?? undefined,
        addressLocality: c.city,
        addressRegion: 'Normandie',
        addressCountry: 'FR'
      }
    },
    performer: band,
    organizer: band
  };
}

export function eventEnd(c: ConcertView): Date {
  return endOf(c);
}

/** JSON-LD des prochains concerts (liste). */
export function upcomingEventsJsonLd(list: ConcertView[], siteUrl: string, band: object, toIso: (d: Date) => string): object[] {
  return list.map(c => eventJsonLd(c, `${siteUrl}/concert/${c.slug}`, band, toIso(c.date), toIso(eventEnd(c))));
}
