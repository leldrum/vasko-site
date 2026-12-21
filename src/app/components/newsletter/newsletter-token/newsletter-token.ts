import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { NewsletterService } from '../../../services/newsletter-service';
import { NewsletterSignup } from '../newsletter-signup/newsletter-signup';

type Action = 'confirmer' | 'desinscription';
type State = 'pending' | 'ok' | 'error';

/**
 * Pages /newsletter/confirmer et /newsletter/desinscription, ouvertes depuis les liens
 * des emails : le jeton est lu dans l'URL (?token=...) et envoyé à l'API à l'ouverture.
 */
@Component({
  selector: 'app-newsletter-token',
  imports: [RouterLink, ButtonModule, ProgressSpinnerModule, NewsletterSignup],
  templateUrl: './newsletter-token.html',
  styleUrl: './newsletter-token.css'
})
export class NewsletterToken {
  private newsletter = inject(NewsletterService);

  /** Donnée de route : action à effectuer. */
  readonly action = input<Action>('confirmer');
  /** Paramètre d'URL ?token=... */
  readonly token = input<string>();

  protected readonly state = signal<State>('pending');
  protected readonly isConfirm = computed(() => this.action() !== 'desinscription');

  constructor() {
    effect(() => {
      const token = (this.token() ?? '').trim();
      const confirm = this.isConfirm();
      untracked(() => this.run(confirm, token));
    });
  }

  private run(confirm: boolean, token: string): void {
    // Jeton absent ou manifestement invalide : inutile d'appeler l'API
    if (!token || token.length > 512) {
      this.state.set('error');
      return;
    }
    this.state.set('pending');
    (confirm ? this.newsletter.confirm(token) : this.newsletter.unsubscribe(token)).subscribe({
      next: () => this.state.set('ok'),
      error: () => this.state.set('error')
    });
  }
}
