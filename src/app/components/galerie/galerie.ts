import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GalleriaModule } from 'primeng/galleria';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { MediaOrigin, MediaStore, MediaView } from '../../stores/media-store';

type Filter = 'tous' | MediaOrigin | 'video';

import { SeoService } from '../../services/seo-service';

@Component({
  selector: 'app-galerie',
  imports: [FormsModule, GalleriaModule, SelectButtonModule, SkeletonModule, MessageModule],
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
  }

  protected store = inject(MediaStore);

  protected readonly filter = signal<Filter>('tous');
  protected readonly filterOptions: { label: string; value: Filter; icon: string }[] = [
    { label: 'Tous', value: 'tous', icon: 'pi pi-th-large' },
    { label: 'Concerts', value: 'concert', icon: 'pi pi-star' },
    { label: 'Répétitions', value: 'repetition', icon: 'pi pi-headphones' },
    { label: 'Vidéos', value: 'video', icon: 'pi pi-video' }
  ];

  protected readonly items = computed<MediaView[]>(() => {
    const all = this.store.views().filter(m => m.kind !== 'audio');
    const f = this.filter();
    if (f === 'tous') return all;
    if (f === 'video') return all.filter(m => m.kind === 'video');
    return all.filter(m => m.origin === f);
  });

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
