import { ConcertView } from './concerts';
import { locationOf } from './event-links';
import { isoDay, slugify } from './slug';

export type PostKind = 'annonce' | 'rappel' | 'merci' | 'libre';
export type Network = 'instagram' | 'facebook';

/** Textes écrits sur le visuel, modifiables avant l'export. */
export interface PostContent {
  kicker: string;
  title: string;
  date: string;
  place: string;
}

export const POST_KIND_LABELS: Record<PostKind, string> = {
  annonce: 'Annonce',
  rappel: 'Rappel',
  merci: 'Remerciement',
  libre: 'Libre'
};

const BASE_HASHTAGS = ['vasko', 'vascorossi', 'rockitalien', 'tribute', 'normandie'];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Types de publication proposés : on annonce un concert à venir, on remercie après un concert passé. */
export function kindsFor(concert: ConcertView | null, now = new Date()): PostKind[] {
  if (!concert) {
    return ['libre'];
  }
  return concert.date.getTime() > now.getTime() ? ['annonce', 'rappel'] : ['merci'];
}

/** « à Caen », « au Havre », « aux Andelys ». */
export function atCity(city: string): string {
  const name = city.trim();
  if (/^le\s/i.test(name)) {
    return `au ${name.slice(3).trim()}`;
  }
  if (/^les\s/i.test(name)) {
    return `aux ${name.slice(4).trim()}`;
  }
  return `à ${name}`;
}

/** « Samedi 26 septembre à 20h30 » ; l'année n'apparaît que si ce n'est pas l'année en cours. */
export function postDate(date: Date, withTime: boolean, now = new Date()): string {
  const day = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' as const } : {})
  });
  const h = date.getHours();
  const m = date.getMinutes();
  // Minuit = heure non renseignée (même règle que la page du concert)
  const time = withTime && (h || m) ? ` à ${h}h${m ? String(m).padStart(2, '0') : ''}` : '';
  return capitalize(day) + time;
}

/** « C'est ce soir », « C'est demain », « Dans 5 jours ». */
export function reminder(date: Date, now = new Date()): string {
  // Jours calendaires, en UTC pour ignorer les changements d'heure
  const days = Math.round((Date.parse(isoDay(date)) - Date.parse(isoDay(now))) / 86_400_000);
  if (days <= 0) {
    return date.getHours() >= 18 ? "C'est ce soir" : "C'est aujourd'hui";
  }
  return days === 1 ? "C'est demain" : `Dans ${days} jours`;
}

export function defaultContent(kind: PostKind, concert: ConcertView | null, now = new Date()): PostContent {
  if (!concert || kind === 'libre') {
    return { kicker: '', title: '', date: '', place: '' };
  }
  if (kind === 'merci') {
    return { kicker: concert.title, title: `Merci ${concert.city} !`, date: postDate(concert.date, false, now), place: '' };
  }
  return {
    kicker: kind === 'rappel' ? reminder(concert.date, now) : 'En concert',
    title: concert.title,
    date: postDate(concert.date, true, now),
    place: capitalize(locationOf(concert))
  };
}

function hashtags(concert: ConcertView | null): string {
  const city = concert ? slugify(concert.city).replace(/-/g, '') : '';
  return [...new Set([...BASE_HASHTAGS, ...(city ? ['concert', city] : [])])].map(t => `#${t}`).join(' ');
}

/** Texte qui accompagne le visuel. `pageUrl` : page du concert, ou accueil du site. */
export function buildCaption(
  network: Network,
  kind: PostKind,
  content: PostContent,
  concert: ConcertView | null,
  pageUrl: string
): string {
  const title = content.title.trim();
  const kicker = content.kicker.trim();
  const details = [
    content.date.trim() && `📅 ${content.date.trim()}`,
    content.place.trim() && `📍 ${content.place.trim()}`
  ].filter(Boolean).join('\n');

  const blocks: string[] = [];
  if (concert && kind === 'merci') {
    blocks.push(
      title,
      [kicker, content.date.trim().toLowerCase()].filter(Boolean).join(', '),
      network === 'instagram'
        ? 'Vous avez des photos ou des vidéos du concert ? Identifiez @vasko_music.'
        : 'Vous avez des photos ou des vidéos du concert ? Partagez-les ici.'
    );
  } else if (concert) {
    blocks.push(
      kind === 'rappel' ? `${kicker} : VASKO en concert ${atCity(concert.city)} !` : `VASKO en concert ${atCity(concert.city)} !`,
      [title, details].filter(Boolean).join('\n'),
      concert.descriptions.map(d => capitalize(d.trim())).join('\n')
    );
  } else {
    blocks.push([kicker, title].filter(Boolean).join('\n'), details);
  }

  // Sur Instagram, les liens d'une légende ne sont pas cliquables : adresse courte
  if (network === 'instagram') {
    blocks.push(`${concert && kind !== 'merci' ? 'Toutes les infos' : 'Toutes nos dates'} sur ${new URL(pageUrl).host}`, hashtags(concert));
  } else {
    blocks.push(`${concert && kind !== 'merci' ? 'Toutes les infos' : 'En savoir plus'} : ${pageUrl}`);
  }
  return blocks.filter(Boolean).join('\n\n');
}
