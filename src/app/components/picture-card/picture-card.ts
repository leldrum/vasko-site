import { Component, input } from '@angular/core';
import { ImageModule } from 'primeng/image';

/** Vignette d'image avec aperçu plein écran (PrimeNG Image). */
@Component({
  selector: 'app-picture-card',
  imports: [ImageModule],
  templateUrl: './picture-card.html',
  styleUrl: './picture-card.css'
})
export class PictureCard {
  /** Image affichée dans la vignette (miniature). */
  readonly imageSrc = input.required<string>();
  /** Image pleine taille de l'aperçu ; par défaut imageSrc. */
  readonly previewSrc = input<string>('');
  readonly imageAlt = input<string>('');
  readonly label = input<string>('');
  readonly date = input<string>('');
}
