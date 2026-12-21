import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { NewsletterService } from '../../../services/newsletter-service';

/** Délai minimum (ms) entre l'affichage et l'envoi : bloque les robots trop rapides. */
const MIN_FILL_DELAY = 3000;

let nextId = 0;

/** Bloc « Prévenez-moi des prochaines dates » : email + consentement obligatoire. */
@Component({
  selector: 'app-newsletter-signup',
  imports: [ReactiveFormsModule, ButtonModule, CheckboxModule, InputTextModule, MessageModule],
  templateUrl: './newsletter-signup.html',
  styleUrl: './newsletter-signup.css'
})
export class NewsletterSignup {
  private newsletter = inject(NewsletterService);
  private readonly openedAt = Date.now();

  /** Identifiants uniques : le bloc peut apparaître sur plusieurs pages. */
  protected readonly uid = `nl-${++nextId}`;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    consent: [false, Validators.requiredTrue],
    // Champ piège invisible pour les robots (honeypot)
    website: ['']
  });

  protected readonly sending = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected invalid(name: 'email' | 'consent'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, website } = this.form.getRawValue();

    // Robot détecté : on affiche le même message, sans rien envoyer
    if (website || Date.now() - this.openedAt < MIN_FILL_DELAY) {
      this.done.set(true);
      return;
    }

    this.sending.set(true);
    this.newsletter.subscribe(email.trim()).subscribe({
      next: () => {
        this.sending.set(false);
        this.done.set(true);
        this.form.reset();
      },
      error: err => {
        this.sending.set(false);
        this.error.set(
          err.status === 429
            ? 'Trop de demandes depuis cette connexion. Réessayez dans une heure.'
            : "L'inscription n'a pas pu être envoyée. Réessayez plus tard."
        );
      }
    });
  }
}
