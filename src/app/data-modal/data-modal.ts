import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { ConcertStore } from '../stores/concert-store';
import { RehearsalStore } from '../stores/rehearsal-store';
import { MediaStore } from '../stores/media-store';
import { ConcertService } from '../services/concert-service';
import { RehearsalService } from '../services/rehearsal-service';
import { MediaService } from '../services/media-service';
import { NewsletterService, NewsletterStats } from '../services/newsletter-service';
import { NotificationService } from '../components/toasts/notification-service';
import { concertType } from '../models/enum/concertType';
import { parseDate } from '../utils/date';

@Component({
  selector: 'app-data-modal',
  imports: [
    RouterLink,
    DatePipe,
    ButtonModule,
    CardModule,
    TabsModule,
    TableModule,
    TagModule,
    BadgeModule,
    TooltipModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule
  ],
  templateUrl: './data-modal.html',
  styleUrl: './data-modal.css'
})
export class DataModal implements OnInit {
  protected concertStore = inject(ConcertStore);
  protected rehearsalStore = inject(RehearsalStore);
  protected mediaStore = inject(MediaStore);

  private concertService = inject(ConcertService);
  private rehearsalService = inject(RehearsalService);
  private mediaService = inject(MediaService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private newsletter = inject(NewsletterService);

  /** Abonnés aux alertes concerts (null tant que non chargé ou en cas d'erreur). */
  protected readonly newsletterStats = signal<NewsletterStats | null>(null);
  protected readonly newsletterError = signal(false);

  protected readonly cards = [
    {
      title: 'Concert',
      image: 'images/concert.png',
      text: 'Titre, date, heure, adresse, lien Google Maps et description.',
      link: '/creation/concert',
      label: 'Créer un concert',
      icon: 'pi pi-star'
    },
    {
      title: 'Média',
      image: 'images/media.png',
      text: 'Une photo, une vidéo ou un son, lié à un concert ou à une répétition.',
      link: '/creation/media',
      label: 'Ajouter un média',
      icon: 'pi pi-images'
    },
    {
      title: 'Setlist',
      image: 'images/concert.png',
      text: 'Répertoire des chansons et une setlist par concert : ordre, réglages, export PDF.',
      link: '/admin/setlist',
      label: 'Gérer les setlists',
      icon: 'pi pi-list'
    },
    {
      title: 'Publication',
      image: 'images/media.png',
      text: "Image et texte prêts pour Instagram et Facebook, à partir d'un concert.",
      link: '/admin/publications',
      label: 'Créer une publication',
      icon: 'pi pi-megaphone'
    },
    {
      title: 'Comptes',
      image: 'images/repette.png',
      text: 'Créer les comptes des membres du groupe, gérer les rôles et les mots de passe provisoires.',
      link: '/admin/comptes',
      label: 'Gérer les comptes',
      icon: 'pi pi-users'
    },
    {
      title: 'Répétition',
      image: 'images/repette.png',
      text: 'Juste une date et une petite description.',
      link: '/creation/repette',
      label: 'Créer une répétition',
      icon: 'pi pi-headphones'
    }
  ];

  protected typeLabel(type: string): string {
    const label = concertType[type as keyof typeof concertType] ?? type;
    return label ? label.charAt(0).toUpperCase() + label.slice(1) : '—';
  }

  protected toDate(date: unknown, time?: unknown): Date | null {
    return parseDate(date, time);
  }

  ngOnInit(): void {
    this.concertStore.getAllConcerts();
    this.rehearsalStore.getAllRehearsals();
    this.mediaStore.getAllMedias();
    this.newsletter.stats().subscribe({
      next: stats => this.newsletterStats.set(stats),
      error: () => this.newsletterError.set(true)
    });
  }

  protected deleteConcert(id: number, title: string): void {
    this.confirmDelete(`le concert « ${title} »`, this.concertService.delete(id), () => this.concertStore.remove(id));
  }

  protected deleteRehearsal(id: number, date: string): void {
    this.confirmDelete(`la répétition du ${date}`, this.rehearsalService.delete(id), () => this.rehearsalStore.remove(id));
  }

  protected deleteMedia(id: number, description: string): void {
    this.confirmDelete(`le média « ${description || id} »`, this.mediaService.delete(id), () => this.mediaStore.remove(id));
  }

  private confirmDelete(label: string, request: Observable<unknown>, onDone: () => void): void {
    this.confirmation.confirm({
      header: 'Confirmer la suppression',
      message: `Supprimer définitivement ${label} ? Cette action est irréversible.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger', icon: 'pi pi-trash' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () =>
        request.subscribe({
          next: () => {
            onDone();
            this.notification.success('Élément supprimé.');
          },
          error: err => this.notification.error(err.error?.message || 'Suppression impossible.')
        })
    });
  }
}
