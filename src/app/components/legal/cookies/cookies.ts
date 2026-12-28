import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../../services/seo-service';

@Component({
  selector: 'app-cookies',
  imports: [RouterLink],
  templateUrl: './cookies.html',
  styleUrl: '../legal.css'
})
export class Cookies {
  constructor() {
    inject(SeoService).update({
      title: 'Cookies | VASKO',
      description: 'Ce que le site du groupe VASKO enregistre dans votre navigateur, et les services externes utilisés.',
      path: '/gestion-cookies'
    });
  }
}
