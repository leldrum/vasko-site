import { Component, inject } from '@angular/core';

import { SeoService } from '../../services/seo-service';

@Component({
  selector: 'app-membres',
  imports: [],
  templateUrl: './membres.html',
  styleUrl: './membres.css'
})
export class Membres {
  constructor() {
    inject(SeoService).update({
      title: 'Les membres | VASKO',
      description: 'Fabrice au chant, Christophe à la guitare, Fred à la basse et Lélyan à la batterie : les quatre musiciens de VASKO.',
      path: '/groupe/membres'
    });
  }


}
