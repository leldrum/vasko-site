import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEGAL_INFO, isComplete } from '../../../data/legal-info';
import { SeoService } from '../../../services/seo-service';
import { LegalValue } from '../legal-value';

@Component({
  selector: 'app-confidentialite',
  imports: [RouterLink, LegalValue],
  templateUrl: './confidentialite.html',
  styleUrl: '../legal.css'
})
export class Confidentialite {
  protected readonly info = LEGAL_INFO;

  constructor() {
    inject(SeoService).update({
      title: 'Politique de confidentialité | VASKO',
      description: 'Données utilisées par le site du groupe VASKO : formulaires, alertes concerts, durées de conservation et droits.',
      path: '/politique-confidentialite',
      noindex: !isComplete(LEGAL_INFO, ['publisherName', 'contactEmail', 'hostName', 'contactRetention'])
    });
  }
}
