import {
  Component,
  DestroyRef,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { ConcertRow } from '../concert-row/concert-row';
import { MediaAlbums, MediaGroup } from '../media-albums/media-albums';
import { ConcertStore } from '../../stores/concert-store';
import { NotificationService } from '../toasts/notification-service';
import { BAND_JSON_LD, SeoService, absoluteUrl } from '../../services/seo-service';
import { countdown } from '../../utils/date';
import { isoDateTimeWithOffset } from '../../utils/slug';
import { eventEnd, eventJsonLd, googleCalendarUrl, icsContent, locationOf } from '../../utils/event-links';

@Component({
  selector: 'app-concert-detail',
  imports: [ConcertRow, RouterLink, DatePipe, ButtonModule, MenuModule, SkeletonModule, MessageModule, MediaAlbums],
  templateUrl: './concert-detail.html',
  styleUrl: './concert-detail.css'
})
export class ConcertDetail implements OnInit {
  protected store = inject(ConcertStore);
  private seo = inject(SeoService);
  private notification = inject(NotificationService);

  /** Paramètre de route :slug */
  readonly slug = input.required<string>();

  protected readonly concert = computed(() => this.store.bySlug(this.slug()));
  protected readonly notFound = computed(() => this.store.loaded() && !this.store.error() && !this.concert());
  protected readonly isUpcoming = computed(() => {
    const c = this.concert();
    return !!c && c.date.getTime() > this.now();
  });
  protected readonly otherDates = computed(() =>
    this.store.upcoming().filter(c => c.slug !== this.slug()).slice(0, 3)
  );

  private readonly now = signal(Date.now());
  protected readonly countdown = computed(() => {
    const c = this.concert();
    return c ? countdown(c.date, new Date(this.now())) : '';
  });

  protected readonly pageUrl = computed(() => absoluteUrl(`/concert/${this.slug()}`));
  protected readonly location = computed(() => {
    const c = this.concert();
    return c ? locationOf(c) : '';
  });
  protected readonly googleCalendar = computed(() => {
    const c = this.concert();
    return c ? googleCalendarUrl(c, this.pageUrl()) : null;
  });

  /** Photos et vidéos du concert ; le titre et la date sont déjà en haut de la page. */
  protected readonly mediaGroups = computed<MediaGroup[]>(() => {
    const c = this.concert();
    return c?.medias.length ? [{ key: c.key, event: null, medias: c.medias }] : [];
  });
  protected readonly mediasTitle = computed(() => {
    const kinds = new Set(this.concert()?.medias.map(m => m.kind));
    return kinds.size > 1 ? 'Photos et vidéos' : kinds.has('video') ? 'Vidéos' : 'Photos';
  });

  protected readonly agendaItems = computed<MenuItem[]>(() => [
    { label: 'Google Agenda', icon: 'pi pi-google', url: this.googleCalendar() ?? undefined, target: '_blank' },
    { label: 'Apple, Outlook (.ics)', icon: 'pi pi-download', command: () => this.downloadIcs() }
  ]);

  protected readonly shareItems = computed<MenuItem[]>(() => {
    const url = this.pageUrl();
    const c = this.concert();
    const text = c ? `VASKO en concert : ${c.title}, ${c.city}` : 'VASKO en concert';
    return [
      { label: 'WhatsApp', icon: 'pi pi-whatsapp', url: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, target: '_blank' },
      { label: 'Facebook', icon: 'pi pi-facebook', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, target: '_blank' },
      { label: 'Copier le lien', icon: 'pi pi-link', command: () => this.copyLink() }
    ];
  });

  protected readonly canNativeShare = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.canNativeShare.set(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
      const timer = setInterval(() => this.now.set(Date.now()), 1000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });

    // Balises SEO, écrites dans la page dès le pré-rendu
    effect(() => {
      const c = this.concert();
      if (c) {
        const when = c.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        this.seo.update({
          title: `${c.title}${c.title.toLowerCase().includes(c.city.toLowerCase()) ? '' : ` - ${c.city}`}, ${c.date.toLocaleDateString('fr-FR')} | VASKO`,
          description: `VASKO, tribute à Vasco Rossi, en concert à ${c.city} le ${when}. ${c.descriptions.join(' ')}`,
          path: `/concert/${c.slug}`,
          image: c.photos[0]?.url ?? null,
          type: 'event',
          jsonLd: eventJsonLd(
            c,
            this.pageUrl(),
            BAND_JSON_LD,
            isoDateTimeWithOffset(c.date),
            isoDateTimeWithOffset(eventEnd(c))
          )
        });
      } else if (this.notFound()) {
        // Concert inconnu (servi par le repli client de nginx) : page exclue de l'indexation
        this.seo.update({
          title: 'Concert introuvable | VASKO',
          description: "Ce concert n'existe pas ou a été supprimé.",
          path: `/concert/${this.slug()}`,
          noindex: true
        });
      }
    });
  }

  ngOnInit(): void {
    this.store.load();
  }

  protected downloadIcs(): void {
    const c = this.concert();
    if (!c) {
      return;
    }
    const blob = new Blob([icsContent(c, this.pageUrl())], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `vasko-${c.slug}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  protected async nativeShare(): Promise<void> {
    const c = this.concert();
    try {
      await navigator.share({
        title: c ? `VASKO - ${c.title}` : 'VASKO',
        text: c ? `VASKO en concert à ${c.city}` : undefined,
        url: this.pageUrl()
      });
    } catch {
      // Partage annulé par l'utilisateur : rien à faire
    }
  }

  private async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.pageUrl());
      this.notification.success('Lien copié.');
    } catch {
      this.notification.error('Impossible de copier le lien.');
    }
  }
}
