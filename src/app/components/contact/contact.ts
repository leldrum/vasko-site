import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { FloatLabelModule } from 'primeng/floatlabel';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { environment } from '../../../environments/environment';
import { NotificationService } from '../toasts/notification-service';

/** Délai minimum (ms) entre l'affichage et l'envoi : bloque les robots trop rapides. */
const MIN_FILL_DELAY = 3000;

import { SeoService } from '../../services/seo-service';

@Component({
  selector: 'app-contact',
  imports: [
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    TextareaModule,
    FloatLabelModule,
    ButtonModule,
    MessageModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './contact.html',
  styleUrl: './contact.css'
})
export class Contact {
  constructor() {
    inject(SeoService).update({
      title: 'Contact et réservation | VASKO',
      description: 'Réservez VASKO pour une soirée, une fête de la musique, un festival ou un événement privé, ou posez-nous une question.',
      path: '/contact'
    });
  }

  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private notification = inject(NotificationService);

  private readonly openedAt = Date.now();

  protected readonly maxLength = { name: 100, email: 254, subject: 150, request: 3000 };

  protected readonly form = this.fb.nonNullable.group({
    subject: ['', [Validators.required, Validators.maxLength(this.maxLength.subject)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(this.maxLength.email)]],
    name: ['', [Validators.required, Validators.maxLength(this.maxLength.name)]],
    request: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(this.maxLength.request)]],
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

    const { website, ...payload } = this.form.getRawValue();

    // Robot détecté : on fait comme si tout s'était bien passé, sans rien envoyer
    if (website || Date.now() - this.openedAt < MIN_FILL_DELAY) {
      this.onSuccess();
      return;
    }

    this.isLoading.set(true);
    this.http
      .post(`${environment.apiUrl}/contact`, {
        subject: payload.subject.trim(),
        email: payload.email.trim(),
        name: payload.name.trim(),
        request: payload.request.trim()
      })
      .subscribe({
        next: () => this.onSuccess(),
        error: () => {
          this.isLoading.set(false);
          this.notification.error("Une erreur est survenue lors de l'envoi. Veuillez réessayer.");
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
    this.notification.success('Message envoyé.');
  }
}
