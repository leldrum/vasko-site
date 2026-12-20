import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, ButtonModule, DividerModule, TooltipModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css'
})
export class Footer {
  protected readonly currentYear = new Date().getFullYear();

  protected readonly socials = [
    { label: 'YouTube', icon: 'pi pi-youtube', url: 'https://www.youtube.com/@Vasko-music' },
    { label: 'Instagram', icon: 'pi pi-instagram', url: 'https://www.instagram.com/vasko_music' },
    { label: 'Facebook', icon: 'pi pi-facebook', url: 'https://www.facebook.com/groups/1428649357427791/' }
  ];
}
