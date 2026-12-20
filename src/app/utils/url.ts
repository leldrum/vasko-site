import { environment } from '../../environments/environment';

/** N'accepte que des URL http(s) absolues (bloque javascript:, data:, ...). */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

/** URL d'un média : absolue telle quelle, relative => servie par l'API. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  if (/^https?:\/\//i.test(url)) {
    // Supprime les doubles "/" dans le chemin (ex : https://api.x.fr//medias/...)
    return safeExternalUrl(url.replace(/([^:/])\/{2,}/g, '$1/'));
  }
  if (url.startsWith('/') && !url.startsWith('//')) {
    return `${environment.apiUrl}${url}`;
  }
  return null;
}

/** Chemin de redirection interne uniquement (évite les open redirects). */
export function safeInternalPath(path: string | null | undefined, fallback = '/'): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    return fallback;
  }
  return path;
}
