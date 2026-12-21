import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { FloatLabelModule } from 'primeng/floatlabel';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { environment } from '../../../environments/environment';
import { NotificationService } from '../toasts/notification-service';
import { SeoService } from '../../services/seo-service';

/** Délai minimum (ms) entre l'affichage et l'envoi : bloque les robots trop rapides. */
const MIN_FILL_DELAY = 3000;

/** Types d'événements déjà cités sur le site. */
const EVENT_TYPES = ['Soirée', 'Fête de la musique', 'Festival', 'Événement privé', 'Autre'];

/** Page /reserver : demande de réservation envoyée au formulaire de contact existant. */
@Component({
  selector: 'app-reserver',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CardModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    FloatLabelModule,
    SelectModule,
    DatePickerModule,
    ButtonModule,
    MessageModule
  ],
  templateUrl: './reserver.html',
  styleUrl: './reserver.css'
})
export class Reserver {
  constructor() {
    inject(SeoService).update({
      title: 'Réserver le groupe | VASKO',
      description: 'Réservez VASKO pour une soirée, une fête de la musique, un festival ou un événement privé en Normandie : envoyez votre demande en ligne.',
      path: '/reserver'
    });
  }

  private http = inject(HttpClient);
  private notification = inject(NotificationService);
  private readonly openedAt = Date.now();

  protected readonly eventTypes = EVENT_TYPES.map(label => ({ label, value: label }));
  protected readonly today = new Date();
  protected readonly maxMessage = 3000;

  protected readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.maxLength(30), Validators.pattern(/^[0-9+ ().-]*$/)]],
    eventType: ['', Validators.required],
    date: [null as Date | null],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    people: [null as number | null, [Validators.min(1), Validators.max(100000)]],
    message: ['', Validators.maxLength(this.maxMessage)],
    // Champ piège invisible pour les robots (honeypot)
    website: ['']
  });

  protected readonly isLoading = signal(false);
  protected readonly sent = signal(false);

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.warn('Merci de compléter correctement le formulaire.');
      return;
    }
    const v = this.form.getRawValue();

    // Robot détecté : on fait comme si tout s'était bien passé, sans rien envoyer
    if (v.website || Date.now() - this.openedAt < MIN_FILL_DELAY) {
      this.onSuccess();
      return;
    }

    const type = (v.eventType ?? '').trim();
    const date = v.date ? v.date.toLocaleDateString('fr-FR') : 'date à définir';
    const subject = `Réservation - ${type} - ${date}`.slice(0, 150);
    const line = (label: string, value: string | number | null | undefined) =>
      `${label} : ${value === null || value === undefined || value === '' ? '—' : value}`;
    const request = [
      'Demande de réservation depuis la page « Réserver VASKO ».',
      '',
      line('Nom', v.name?.trim()),
      line('Email', v.email?.trim()),
      line('Téléphone', v.phone?.trim()),
      line("Type d'événement", type),
      line('Date souhaitée', v.date ? v.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : null),
      line('Ville', v.city?.trim()),
      line('Nombre de personnes (environ)', v.people),
      '',
      'Message :',
      v.message?.trim() || '(aucun message)'
    ].join('\n');

    this.isLoading.set(true);
    this.http
      .post(`${environment.apiUrl}/contact`, {
        subject,
        name: (v.name ?? '').trim(),
        email: (v.email ?? '').trim(),
        request
      })
      .subscribe({
        next: () => this.onSuccess(),
        error: err => {
          this.isLoading.set(false);
          this.notification.error(
            err.status === 429
              ? 'Trop de demandes envoyées depuis cette connexion. Réessayez dans une heure.'
              : "Une erreur est survenue lors de l'envoi. Veuillez réessayer."
          );
        }
      });
  }

  protected reset(): void {
    this.form.reset();
    this.sent.set(false);
  }

  private onSuccess(): void {
    this.isLoading.set(false);
    this.sent.set(true);
    this.form.reset();
    this.notification.success('Demande envoyée.');
  }
}
