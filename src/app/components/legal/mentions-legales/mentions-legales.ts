import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEGAL_INFO, isComplete } from '../../../data/legal-info';
import { SeoService } from '../../../services/seo-service';
import { LegalValue } from '../legal-value';

@Component({
  selector: 'app-mentions-legales',
  imports: [RouterLink, LegalValue],
  templateUrl: './mentions-legales.html',
  styleUrl: '../legal.css'
})
export class MentionsLegales {
  protected readonly info = LEGAL_INFO;

  constructor() {
    inject(SeoService).update({
      title: 'Mentions légales | VASKO',
      description: 'Éditeur, directeur de la publication et hébergeur du site du groupe VASKO.',
      path: '/mentions-legales',
      noindex: !isComplete(LEGAL_INFO, [
        'publisherName',
        'publisherStatus',
        'publisherAddress',
        'publisherPhone',
        'contactEmail',
        'publicationDirector',
        'hostName',
        'hostAddress',
        'hostPhone'
      ])
    });
  }
}
