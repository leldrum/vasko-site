import { Component, inject } from '@angular/core';
import { MEMBERS } from '../../data/members';
import { SeoService } from '../../services/seo-service';

@Component({
  selector: 'app-membres',
  imports: [],
  templateUrl: './membres.html',
  styleUrl: './membres.css'
})
export class Membres {
  protected readonly members = MEMBERS;

  constructor() {
    inject(SeoService).update({
      title: 'Les membres | VASKO',
      description: 'Les quatre musiciens de VASKO, tribute à Vasco Rossi : chant, guitare, basse et batterie.',
      path: '/groupe/membres'
    });
  }
}
