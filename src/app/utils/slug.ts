/** "Fête de la musique d'Argences" -> "fete-de-la-musique-d-argences" */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Date locale au format AAAA-MM-JJ. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Décalage horaire de Paris (en minutes) pour une heure "murale" donnée.
 * Ne dépend pas du fuseau de la machine : le pré-rendu peut tourner en UTC.
 */
function parisOffsetMinutes(date: Date): number {
  try {
    const wallAsUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
    const name =
      new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
        .formatToParts(new Date(wallAsUtc))
        .find(p => p.type === 'timeZoneName')?.value ?? '';
    const m = name.match(/GMT([+-])(\d{2}):?(\d{2})?/);
    if (m) {
      return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
    }
  } catch {
    // Intl sans données de fuseaux : repli sur le fuseau de la machine
  }
  return -date.getTimezoneOffset();
}

/** Heure de Paris au format ISO 8601 avec décalage (ex : 2027-02-14T20:30:00+01:00). */
export function isoDateTimeWithOffset(date: Date): string {
  const offset = parisOffsetMinutes(date);
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return (
    `${isoDay(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:00` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}
