import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../environments/environment';

export interface SeoData {
  title: string;
  description: string;
  /** Chemin de la page, ex : /concert/2027-02-14-soiree */
  path: string;
  /** Image de partage (URL absolue ou chemin du site). */
  image?: string | null;
  type?: 'website' | 'article' | 'event';
  /** Données structurées schema.org (JSON-LD). */
  jsonLd?: object | object[] | null;
  noindex?: boolean;
}

export const SITE_NAME = 'VASKO';
export const DEFAULT_IMAGE = '/images/principal.png';
export const SOCIAL_LINKS = [
  'https://www.youtube.com/@Vasko-music',
  'https://www.instagram.com/vasko_music',
  'https://www.facebook.com/groups/1428649357427791/'
];

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return environment.siteUrl + (pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`);
}

/** Groupe VASKO au format schema.org, réutilisé dans les événements. */
export const BAND_JSON_LD = {
  '@type': 'MusicGroup',
  name: SITE_NAME,
  url: environment.siteUrl,
  genre: ['Rock', 'Rock italien'],
  description: 'Cover band de Vasco Rossi basé dans le Calvados.',
  foundingDate: '2014',
  foundingLocation: { '@type': 'Place', name: 'Calvados, Normandie' },
  sameAs: SOCIAL_LINKS
};

/**
 * Titre, description, balises Open Graph / Twitter, URL canonique
 * et JSON-LD. Fonctionne pendant le rendu serveur (lu par Google et
 * par les aperçus de liens Facebook, WhatsApp, etc.).
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  public update(data: SeoData): void {
    const url = absoluteUrl(data.path);
    const image = absoluteUrl(data.image || DEFAULT_IMAGE);
    const description = data.description.replace(/\s+/g, ' ').trim().slice(0, 300);

    this.title.setTitle(data.title);
    this.setMeta('name', 'description', description);
    this.setMeta('name', 'robots', data.noindex ? 'noindex, nofollow' : 'index, follow');

    this.setMeta('property', 'og:site_name', SITE_NAME);
    this.setMeta('property', 'og:locale', 'fr_FR');
    this.setMeta('property', 'og:type', data.type === 'event' ? 'website' : data.type ?? 'website');
    this.setMeta('property', 'og:title', data.title);
    this.setMeta('property', 'og:description', description);
    this.setMeta('property', 'og:url', url);
    this.setMeta('property', 'og:image', image);

    this.setMeta('name', 'twitter:card', 'summary_large_image');
    this.setMeta('name', 'twitter:title', data.title);
    this.setMeta('name', 'twitter:description', description);
    this.setMeta('name', 'twitter:image', image);

    this.setCanonical(url);
    this.setJsonLd(data.jsonLd ?? null);
  }

  private setMeta(attr: 'name' | 'property', key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setJsonLd(data: object | object[] | null): void {
    const id = 'vasko-jsonld';
    this.document.getElementById(id)?.remove();
    // Rien à décrire (ex : aucun concert à venir) : pas de bloc vide
    if (!data || (Array.isArray(data) && data.length === 0)) {
      return;
    }
    const script = this.document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    // Échappe "<" pour qu'un titre en base ne puisse jamais fermer la balise <script>
    const graph = Array.isArray(data) ? data : [data];
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}
