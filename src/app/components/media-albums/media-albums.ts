import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, afterRenderEffect, computed, inject, input, signal } from '@angular/core';
import { GalleriaModule } from 'primeng/galleria';
import { MediaEvent, MediaView } from '../../utils/medias';
import { TileSize, buildMosaic } from '../../utils/mosaic';

interface Tile {
  media: MediaView;
  /** Position dans la visionneuse, qui parcourt tous les médias affichés. */
  index: number;
  caption: string;
  size: TileSize;
  mobileSize: TileSize;
}

/** Médias d'un même concert ou d'une même répétition. */
export interface MediaGroup {
  key: string;
  event: MediaEvent | null;
  medias: MediaView[];
}

interface Album {
  key: string;
  event: MediaEvent | null;
  summary: string;
  cols: number;
  mobileCols: number;
  tiles: Tile[];
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Photos d'abord, puis vidéos, chacune dans l'ordre d'ajout. */
function byKindThenAdded(a: MediaView, b: MediaView): number {
  return Number(a.kind === 'video') - Number(b.kind === 'video')
    || (a.uploadedAt ?? '').localeCompare(b.uploadedAt ?? '')
    || a.id - b.id;
}

/** Un média vertical vient en deuxième, à côté du premier : c'est là qu'il s'insère sans laisser de vide. */
function arrange(medias: MediaView[], portraits: ReadonlySet<number>): MediaView[] {
  const sorted = [...medias].sort(byKindThenAdded);
  const landscape = sorted.filter(m => !portraits.has(m.id));
  return [...landscape.slice(0, 1), ...sorted.filter(m => portraits.has(m.id)), ...landscape.slice(1)];
}

/** Mosaïques de photos et vidéos, une par groupe, avec leur visionneuse commune. */
@Component({
  selector: 'app-media-albums',
  imports: [DatePipe, GalleriaModule],
  templateUrl: './media-albums.html',
  styleUrl: './media-albums.css'
})
export class MediaAlbums {
  readonly groups = input.required<MediaGroup[]>();
  /** Titre, date et ville au-dessus de chaque mosaïque ; inutiles sur la page d'un concert. */
  readonly showHeaders = input(true);

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Page pré-rendue : un média peut être chargé avant le démarrage d'Angular,
    // son événement load ou loadedmetadata est alors déjà passé
    afterRenderEffect(() => {
      this.albums();
      this.host.nativeElement.querySelectorAll<HTMLElement>('video[data-id], img[data-id]').forEach(el => this.measure(el));
    });
  }

  /** Médias verticaux, repérés une fois leurs dimensions connues. */
  private readonly portraits = signal<ReadonlySet<number>>(new Set());

  protected readonly albums = computed<Album[]>(() => {
    const portraits = this.portraits();
    let index = 0;
    return this.groups()
      .map(({ key, event, medias }) => ({ key, event, medias: arrange(medias, portraits) }))
      .map(({ key, event, medias }) => {
        const tall = medias.map(m => portraits.has(m.id));
        const desktop = buildMosaic(tall, [4, 3]);
        const mobile = buildMosaic(tall, [2]);
        const videos = medias.filter(m => m.kind === 'video').length;
        const photos = medias.length - videos;
        return {
          key,
          event,
          summary: [photos && plural(photos, 'photo'), videos && plural(videos, 'vidéo')].filter(Boolean).join(', '),
          cols: desktop.cols,
          mobileCols: mobile.cols,
          tiles: medias.map((media, i) => ({
            media,
            index: index++,
            // Une même légende sur plusieurs médias n'apprend rien : le titre de l'album suffit
            caption: medias.filter(m => m.description === media.description).length > 1 ? '' : media.description,
            size: desktop.sizes[i],
            mobileSize: mobile.sizes[i]
          }))
        };
      });
  });

  /** Médias dans l'ordre affiché, pour la visionneuse. */
  protected readonly items = computed<MediaView[]>(() => this.albums().flatMap(a => a.tiles.map(t => t.media)));

  protected readonly viewerVisible = signal(false);
  protected readonly activeIndex = signal(0);

  protected readonly responsiveOptions = [
    { breakpoint: '1024px', numVisible: 5 },
    { breakpoint: '768px', numVisible: 3 },
    { breakpoint: '560px', numVisible: 2 }
  ];

  /** Retient les photos et vidéos verticales pour leur donner une tuile en hauteur. */
  protected measure(el: EventTarget | null): void {
    const video = el instanceof HTMLVideoElement;
    if (!video && !(el instanceof HTMLImageElement)) {
      return;
    }
    const id = Number(el.dataset['id']);
    const portrait = video ? el.videoHeight > el.videoWidth : el.naturalHeight > el.naturalWidth;
    if (portrait && !this.portraits().has(id)) {
      this.portraits.update(set => new Set(set).add(id));
    }
  }

  /** Fermeture de la visionneuse avec la touche Échap. */
  @HostListener('document:keydown.escape')
  protected close(): void {
    this.viewerVisible.set(false);
  }

  protected open(index: number): void {
    this.activeIndex.set(index);
    this.viewerVisible.set(true);
  }
}
