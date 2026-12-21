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
      label: 'Le Groupe',
      icon: 'pi pi-users',
      items: [
        { label: 'Notre Histoire', icon: 'pi pi-book', routerLink: '/groupe/histoire' },
        { label: 'Les Membres', icon: 'pi pi-star', routerLink: '/groupe/membres' }
      ]
    },
    { label: 'Concerts', icon: 'pi pi-calendar', routerLink: '/concert' },
    { label: 'Galerie', icon: 'pi pi-images', routerLink: '/galerie' },
    { label: 'Réserver', icon: 'pi pi-ticket', routerLink: '/reserver' },
    { label: 'Contact', icon: 'pi pi-envelope', routerLink: '/contact' }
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
                  { label: 'Comptes', icon: 'pi pi-users', routerLink: '/admin/comptes' }
                ]
              : []),
            { label: 'Mot de passe', icon: 'pi pi-key', routerLink: '/compte/mot-de-passe' },
            { label: 'Déconnexion', icon: 'pi pi-sign-out', command: () => this.logout() }
          ]
        }
      : { label: 'Se connecter', icon: 'pi pi-sign-in', routerLink: '/login', styleClass: 'mobile-only' }
  ]);

  protected goToPassword(): void {
    this.router.navigateByUrl('/compte/mot-de-passe');
  }

  protected logout(): void {
    this.auth.logout('/');
    this.notification.info('Vous êtes déconnecté.');
  }
}
