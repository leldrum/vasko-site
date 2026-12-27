import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { MenubarModule } from 'primeng/menubar';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../services/auth-service';
import { NotificationService } from '../toasts/notification-service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, MenubarModule, ButtonModule, TooltipModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  protected auth = inject(AuthService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  private readonly baseItems: MenuItem[] = [
    {
      label: 'Le groupe',
      items: [
        { label: 'Notre histoire', routerLink: '/groupe/histoire' },
        { label: 'Les membres', routerLink: '/groupe/membres' }
      ]
    },
    { label: 'Concerts', routerLink: '/concert' },
    { label: 'Galerie', routerLink: '/galerie' },
    { label: 'Contact', routerLink: '/contact' },
    // Sur ordinateur, la réservation est un bouton à droite de la barre
    { label: 'Réserver', routerLink: '/reserver', styleClass: 'mobile-only' }
  ];

  /** Sur mobile, les actions de connexion sont aussi dans le menu déroulant. */
  protected readonly items = computed<MenuItem[]>(() => [
    ...this.baseItems,
    this.auth.isLoggedIn()
      ? {
          label: this.auth.isAdmin() ? 'Administration' : 'Mon compte',
          icon: 'pi pi-cog',
          styleClass: 'mobile-only',
          items: [
            ...(this.auth.isAdmin()
              ? [
                  { label: 'Gérer', icon: 'pi pi-sliders-h', routerLink: '/admin' },
                  { label: 'Setlists', icon: 'pi pi-list', routerLink: '/admin/setlist' },
                  { label: 'Publications', icon: 'pi pi-megaphone', routerLink: '/admin/publications' },
                  { label: 'Comptes', icon: 'pi pi-users', routerLink: '/admin/comptes' }
                ]
              : []),
            { label: 'Mot de passe', icon: 'pi pi-key', routerLink: '/compte/mot-de-passe' },
            { label: 'Déconnexion', icon: 'pi pi-sign-out', command: () => this.logout() }
          ]
        }
      : { label: 'Se connecter', routerLink: '/login', styleClass: 'mobile-only' }
  ]);

  protected goToPassword(): void {
    this.router.navigateByUrl('/compte/mot-de-passe');
  }

  protected logout(): void {
    this.auth.logout('/');
    this.notification.info('Vous êtes déconnecté.');
  }
}
