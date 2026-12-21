import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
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
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    this.store.load();
  }

  protected setYear(value: string | null): void {
    this.year.set(value ?? 'tous');
  }
}
