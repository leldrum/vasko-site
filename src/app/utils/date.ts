/**
 * Convertit les formats de date renvoyés par l'API / le formulaire
 * ("2026-09-26", "26-09-2026", "26/09/2026", [2026, 9, 26]) en Date locale.
 */
export function parseDate(date: unknown, time?: unknown): Date | null {
  let y: number, m: number, d: number;

  if (Array.isArray(date) && date.length >= 3) {
    [y, m, d] = date.map(Number);
  } else if (typeof date === 'string') {
    const iso = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const fr = date.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (iso) {
      [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    } else if (fr) {
      [y, m, d] = [Number(fr[3]), Number(fr[2]), Number(fr[1])];
    } else {
      return null;
    }
    // Heure éventuellement incluse dans la date ISO
    const t = date.match(/T(\d{1,2}):(\d{2})/);
    if (t && time === undefined) {
      time = `${t[1]}:${t[2]}`;
    }
  } else {
    return null;
  }

  let h = 0, min = 0;
  if (Array.isArray(time) && time.length >= 2) {
    [h, min] = time.map(Number);
  } else if (typeof time === 'string') {
    const t = time.match(/(\d{1,2})[:h](\d{2})/);
    if (t) {
      [h, min] = [Number(t[1]), Number(t[2])];
    }
  }

  if (h > 23 || min > 59) {
    return null;
  }
  const result = new Date(y, m - 1, d, h, min);
  // new Date() reporte les débordements (31/02 -> 03/03) : on refuse les dates impossibles
  if (isNaN(result.getTime()) || result.getFullYear() !== y || result.getMonth() !== m - 1 || result.getDate() !== d) {
    return null;
  }
  return result;
}

/** "12j 04:05:09" jusqu'à la date cible. */
export function countdown(target: Date, now = new Date()): string {
  let diff = Math.max(0, target.getTime() - now.getTime());
  const day = 86_400_000, hour = 3_600_000, minute = 60_000;
  const j = Math.floor(diff / day); diff -= j * day;
  const h = Math.floor(diff / hour); diff -= h * hour;
  const m = Math.floor(diff / minute); diff -= m * minute;
  const s = Math.floor(diff / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(j)}j ${p(h)}:${p(m)}:${p(s)}`;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Date locale -> "yyyy-MM-dd" (format des setlists). */
export function toIsoDate(date: Date | null | undefined): string | null {
  return date ? `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` : null;
}

/** Date locale -> "dd-MM-yyyy" (format des concerts et répétitions de l'API). */
export function toApiDate(date: Date | null | undefined): string | null {
  return date ? `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}` : null;
}
