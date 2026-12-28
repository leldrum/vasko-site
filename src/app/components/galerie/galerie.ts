import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { MediaStore, MediaView } from '../../stores/media-store';
import { SeoService } from '../../services/seo-service';
import { MediaAlbums, MediaGroup } from '../media-albums/media-albums';

type Filter = 'tous' | 'image' | 'video';

@Component({
  selector: 'app-galerie',
  imports: [FormsModule, MediaAlbums, SelectButtonModule, SkeletonModule, MessageModule],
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
    { label: 'Tout', value: 'tous', icon: 'pi pi-th-large' },
    { label: 'Photos', value: 'image', icon: 'pi pi-image' },
    { label: 'Vidéos', value: 'video', icon: 'pi pi-video' }
  ];

  /** Un groupe par concert ou répétition, du plus récent au plus ancien. */
  protected readonly groups = computed<MediaGroup[]>(() => {
    const filter = this.filter();
    const groups = new Map<string, MediaView[]>();
    for (const m of this.store.views()) {
      if (m.kind === 'audio' || (filter !== 'tous' && m.kind !== filter)) {
        continue;
      }
      const key = m.event?.key ?? 'autres';
      groups.set(key, [...(groups.get(key) ?? []), m]);
    }
    return [...groups]
      .map(([key, medias]) => ({ key, event: medias[0].event, medias }))
      // Sans date : à la fin
      .sort((a, b) => (b.event?.date?.getTime() ?? 0) - (a.event?.date?.getTime() ?? 0));
  });

  protected readonly audios = computed(() => this.store.views().filter(m => m.kind === 'audio'));

  ngOnInit(): void {
    this.store.load();
  }

  protected setFilter(value: Filter | null): void {
    this.filter.set(value ?? 'tous');
  }
}
