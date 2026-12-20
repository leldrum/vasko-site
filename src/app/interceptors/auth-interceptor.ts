import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth-service';
import { NotificationService } from '../components/toasts/notification-service';

/**
 * Ajoute le token JWT uniquement aux requêtes vers notre API
 * (jamais vers un domaine tiers) et gère l'expiration de session.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const notification = inject(NotificationService);

  const isApiRequest = req.url.startsWith(environment.apiUrl + '/');
  const token = isApiRequest ? auth.getToken() : null;

  const request = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (isApiRequest && error instanceof HttpErrorResponse) {
        if (error.status === 401 && token) {
          auth.logout('/login');
          notification.warn('Votre session a expiré, veuillez vous reconnecter.');
        } else if (error.status === 403) {
          notification.error("Vous n'avez pas les droits pour effectuer cette action.");
        }
      }
      return throwError(() => error);
    })
  );
};
