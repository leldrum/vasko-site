import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';

import { SeoService } from '../../services/seo-service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, ButtonModule],
  template: `
    <section class="nf">
      <p class="code">404</p>
      <h1>Page introuvable</h1>
      <p>Cette page n'existe pas ou a été déplacée.</p>
      <a pButton routerLink="/" label="Retour à l'accueil" icon="pi pi-home" class="btn-neon"></a>
    </section>
  `,
  styles: `
    .nf { text-align: center; padding: 5rem 1rem; max-width: 36rem; margin: 0 auto; }
    .code { font-family: 'Bebas Neue', sans-serif; font-size: 8rem; line-height: 1; margin: 0;
      color: var(--vasko-yellow); text-shadow: 0 0 20px rgba(255, 254, 3, .6); }
    h1 { font-size: 1.75rem; font-weight: 700; margin: .5rem 0 1rem; }
    p { color: #a1a1aa; margin: 0 0 2rem; }
  `
})
export class NotFound {
  constructor() {
    inject(SeoService).update({
      title: 'Page introuvable | VASKO',
      description: "Cette page n'existe pas ou a été déplacée.",
      path: '/404', noindex: true
    });
  }
}
