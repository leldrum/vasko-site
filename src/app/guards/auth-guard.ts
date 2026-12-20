import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth-service';

const PASSWORD_PAGE = '/compte/mot-de-passe';

/** Connecté, quel que soit le rôle (ex : changement de mot de passe). */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
};

/**
 * Administration : connecté, rôle ADMIN, et mot de passe provisoire déjà changé.
 * (L'API refuse de toute façon les actions aux non-admins.)
 */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
  }

  const decide = () => {
    if (auth.mustChangePassword()) {
      return router.createUrlTree([PASSWORD_PAGE]);
    }
    return auth.isAdmin() ? true : router.createUrlTree([PASSWORD_PAGE]);
  };

  // Profil inconnu (session ouverte avant cette version) : on le relit d'abord
  return auth.profile() ? decide() : auth.refreshProfile().pipe(map(() => decide()));
};

/** Réservé aux visiteurs non connectés (ex : page de connexion). */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree([auth.mustChangePassword() ? PASSWORD_PAGE : '/admin']);
};
