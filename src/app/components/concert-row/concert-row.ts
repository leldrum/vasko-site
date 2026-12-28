import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConcertView } from '../../stores/concert-store';

/** Ligne d'une liste de dates (façon affiche de tournée) : toute la ligne mène à la page du concert. */
@Component({
  selector: 'app-concert-row',
  imports: [DatePipe, RouterLink],
  templateUrl: './concert-row.html',
  styleUrl: './concert-row.css'
})
export class ConcertRow {
  readonly concert = input.required<ConcertView>();
  readonly upcoming = input<boolean>(false);
  /** Sans description ni photo, pour les listes courtes. */
  readonly compact = input<boolean>(false);
}
