import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, OnInit, afterRenderEffect, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GalleriaModule } from 'primeng/galleria';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { MediaEvent, MediaStore, MediaView } from '../../stores/media-store';
import { SeoService } from '../../services/seo-service';
import { TileSize, buildMosaic } from '../../utils/mosaic';

type Filter = 'tous' | 'image' | 'video';

interface Tile {
  media: MediaView;
  /** Position dans la visionneuse, qui parcourt tous les médias affichés. */
  index: number;
  caption: string;
  size: TileSize;
  mobileSize: TileSize;
}

/** Médias d'un même concert ou d'une même répétition. */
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

@Component({
  selector: 'app-galerie',
  imports: [DatePipe, FormsModule, GalleriaModule, SelectButtonModule, SkeletonModule, MessageModule],
  templateUrl: './galerie.html',
  styleUrl: './galerie.css'
})
export class Galerie implements OnInit {
  constructor() {
    inject(SeoService).update({
      title: 'Galerie photos et vidéos | VASKO',
      description: 'Photos et vidéos des concerts et répétitions de VASKO, tribute à Vasco Rossi en Normandie.',
      path: '/galerie'
    });
    // Page pré-rendue : un média peut être chargé avant le démarrage d'Angular,
    // son événement load ou loadedmetadata est alors déjà passé
    afterRenderEffect(() => {
      this.albums();
      this.host.nativeElement.querySelectorAll<HTMLElement>('video[data-id], img[data-id]').forEach(el => this.measure(el));
    });
  }

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected store = inject(MediaStore);

  protected readonly filter = signal<Filter>('tous');
  protected readonly filterOptions: { label: string; value: Filter; icon: string }[] = [
    { label: 'Tout', value: 'tous', icon: 'pi pi-th-large' },
    { label: 'Photos', value: 'image', icon: 'pi pi-image' },
    { label: 'Vidéos', value: 'video', icon: 'pi pi-video' }
  ];

  /** Médias verticaux, repérés une fois leurs dimensions connues. */
  private readonly portraits = signal<ReadonlySet<number>>(new Set());

  /** Un album par concert ou répétition, du plus récent au plus ancien. */
  protected readonly albums = computed<Album[]>(() => {
    const filter = this.filter();
    const portraits = this.portraits();
    const groups = new Map<string, MediaView[]>();
    for (const m of this.store.views()) {
      if (m.kind === 'audio' || (filter !== 'tous' && m.kind !== filter)) {
        continue;
      }
      const key = m.event?.key ?? 'autres';
      groups.set(key, [...(groups.get(key) ?? []), m]);
    }

    let index = 0;
    return [...groups]
      .map(([key, medias]) => ({ key, event: medias[0].event, medias: arrange(medias, portraits) }))
      // Sans date : à la fin
      .sort((a, b) => (b.event?.date?.getTime() ?? 0) - (a.event?.date?.getTime() ?? 0))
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

  protected readonly audios = computed(() => this.store.views().filter(m => m.kind === 'audio'));

  protected readonly viewerVisible = signal(false);
  protected readonly activeIndex = signal(0);

  protected readonly responsiveOptions = [
    { breakpoint: '1024px', numVisible: 5 },
    { breakpoint: '768px', numVisible: 3 },
    { breakpoint: '560px', numVisible: 2 }
  ];

  ngOnInit(): void {
    this.store.load();
  }

  protected setFilter(value: Filter | null): void {
    this.filter.set(value ?? 'tous');
  }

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
