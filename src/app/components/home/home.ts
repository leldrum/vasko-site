import { Component, DestroyRef, OnInit, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { PictureCard } from '../picture-card/picture-card';
import { NewsletterSignup } from '../newsletter/newsletter-signup/newsletter-signup';
import { ConcertStore } from '../../stores/concert-store';
import { MediaStore } from '../../stores/media-store';
import { countdown } from '../../utils/date';
import { BAND_JSON_LD, SOCIAL_LINKS, SeoService } from '../../services/seo-service';
import { upcomingEventsJsonLd } from '../../utils/event-links';
import { isoDateTimeWithOffset } from '../../utils/slug';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe, ButtonModule, CardModule, SkeletonModule, TagModule, PictureCard, NewsletterSignup],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  protected concerts = inject(ConcertStore);
  protected medias = inject(MediaStore);

  /** Vidéo YouTube (domaine sans cookies, ID fixe). */
  private static readonly YOUTUBE_ID = 'JGBokIr_tPw';
  protected readonly youtubeEmbedUrl: SafeResourceUrl;

  private readonly now = signal(Date.now());

  protected readonly nextConcert = this.concerts.next;
  protected readonly countdown = computed(() => {
    const next = this.nextConcert();
    return next ? countdown(next.date, new Date(this.now())) : '';
  });

  protected readonly latestPictures = computed(() => this.medias.images().slice(0, 6));

  protected readonly socials = [
    { label: 'Instagram', icon: 'pi pi-instagram', url: 'https://www.instagram.com/vasko_music' },
    { label: 'Facebook', icon: 'pi pi-facebook', url: 'https://www.facebook.com/groups/1428649357427791/' },
    { label: 'YouTube', icon: 'pi pi-youtube', url: 'https://www.youtube.com/@Vasko-music' }
  ];

  protected readonly stats = [
    { value: `${new Date().getFullYear() - 2014}+`, label: "Années d'existence", hint: 'Depuis 2014' },
    { value: '30+', label: 'Concerts', hint: 'En Normandie' },
    { value: '1000', label: 'Spectateurs', hint: "Festival d'Émieville, 2017" },
    { value: '4', label: 'Musiciens', hint: 'Chant, guitare, basse, batterie' }
  ];

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      seo.update({
        title: 'VASKO | Tribute rock italien à Vasco Rossi',
        description:
          'VASKO, cover band de Vasco Rossi fondé en 2014 dans le Calvados : prochains concerts, photos, vidéos et réservation pour vos événements.',
        path: '/',
        jsonLd: [
          {
            ...BAND_JSON_LD,
            '@id': `${environment.siteUrl}/#band`,
            image: `${environment.siteUrl}/images/principal.png`,
            sameAs: SOCIAL_LINKS
          },
          { '@type': 'WebSite', name: 'VASKO', url: environment.siteUrl, inLanguage: 'fr-FR' },
          ...upcomingEventsJsonLd(this.concerts.upcoming().slice(0, 10), environment.siteUrl, BAND_JSON_LD, isoDateTimeWithOffset)
        ]
      });
    });

    const sanitizer = inject(DomSanitizer);
    // URL construite uniquement à partir de constantes : pas d'entrée utilisateur
    this.youtubeEmbedUrl = sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${Home.YOUTUBE_ID}?rel=0&modestbranding=1`
    );

    // Le compte à rebours ne tourne que dans le navigateur (pas pendant le pré-rendu)
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setInterval(() => this.now.set(Date.now()), 1000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  ngOnInit(): void {
    this.concerts.load();
    this.medias.load();
  }
}
