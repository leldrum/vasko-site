import { Component, DestroyRef, OnInit, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { ConcertStore, ConcertView } from '../../stores/concert-store';
import { NewsletterSignup } from '../newsletter/newsletter-signup/newsletter-signup';
import { countdown } from '../../utils/date';
import { BAND_JSON_LD, SeoService } from '../../services/seo-service';
import { upcomingEventsJsonLd } from '../../utils/event-links';
import { isoDateTimeWithOffset } from '../../utils/slug';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-concert',
  imports: [RouterLink, DatePipe, NgTemplateOutlet, FormsModule, ButtonModule, SelectButtonModule, TagModule, SkeletonModule, MessageModule, NewsletterSignup],
  templateUrl: './concert.html',
  styleUrl: './concert.css'
})
export class Concert implements OnInit {
  protected store = inject(ConcertStore);

  protected readonly year = signal<string>('tous');
  private readonly now = signal(Date.now());

  protected readonly next = this.store.next;
  protected readonly countdown = computed(() => {
    const next = this.next();
    return next ? countdown(next.date, new Date(this.now())) : '';
  });

  protected readonly yearOptions = computed(() => {
    const years = [...new Set(this.store.all().map(c => String(c.date.getFullYear())))];
    return [{ label: 'Tous', value: 'tous' }, ...years.map(y => ({ label: y, value: y }))];
  });

  private readonly byYear = (list: ConcertView[]) =>
    this.year() === 'tous' ? list : list.filter(c => String(c.date.getFullYear()) === this.year());

  protected readonly upcoming = computed(() => this.byYear(this.store.upcoming()));
  protected readonly past = computed(() => this.byYear(this.store.past()));

  protected readonly stats = computed(() => {
    const past = this.store.past();
    return [
      { value: past.length, label: 'Concerts joués' },
      { value: new Set(past.map(c => c.city.trim().toLowerCase())).size, label: 'Villes visitées' },
      { value: new Set(past.map(c => c.date.getFullYear())).size, label: "Années d'activité" },
      { value: this.store.upcoming().length, label: 'À venir' }
    ];
  });

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const next = this.store.next();
      seo.update({
        title: 'Concerts | VASKO',
        description: next
          ? `Prochain concert de VASKO : ${next.title} à ${next.city} le ${next.date.toLocaleDateString('fr-FR')}. Toutes les dates passées et à venir du tribute à Vasco Rossi.`
          : 'Toutes les dates passées et à venir de VASKO, tribute à Vasco Rossi en Normandie.',
        path: '/concert',
        jsonLd: upcomingEventsJsonLd(this.store.upcoming(), environment.siteUrl, BAND_JSON_LD, isoDateTimeWithOffset)
      });
    });

    // Le compte à rebours ne tourne que dans le navigateur (pas pendant le pré-rendu)
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setInterval(() => this.now.set(Date.now()), 1000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  ngOnInit(): void {
    this.store.load();
  }

  protected setYear(value: string | null): void {
    this.year.set(value ?? 'tous');
  }
}
