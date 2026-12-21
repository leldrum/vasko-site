import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { NewsletterService } from '../../../services/newsletter-service';
import { NewsletterSignup } from '../newsletter-signup/newsletter-signup';

type Action = 'confirmer' | 'desinscription';
type State = 'idle' | 'pending' | 'ok' | 'error';

/**
 * Pages /newsletter/confirmer et /newsletter/desinscription, ouvertes depuis les liens
 * des emails : le jeton est lu dans l'URL (?token=...) et n'est envoyé à l'API qu'au clic
 * sur le bouton (un antivirus qui ouvre les liens ne confirme ni ne désinscrit personne).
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

  protected readonly state = signal<State>('idle');
  protected readonly isConfirm = computed(() => this.action() !== 'desinscription');
  /** Jeton absent ou manifestement invalide : pas de bouton, inutile d'appeler l'API. */
  protected readonly validToken = computed(() => {
    const token = (this.token() ?? '').trim();
    return token && token.length <= 512 ? token : null;
  });

  protected run(): void {
    const token = this.validToken();
    if (!token || this.state() === 'pending') {
      return;
    }
    this.state.set('pending');
    (this.isConfirm() ? this.newsletter.confirm(token) : this.newsletter.unsubscribe(token)).subscribe({
      next: () => this.state.set('ok'),
      error: () => this.state.set('error')
    });
  }
}
