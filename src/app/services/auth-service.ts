import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { User, Userlogin } from '../models/user-model';

interface LoginResponse {
  token?: string;
}

interface JwtPayload {
  exp?: number;
  sub?: string;
  [key: string]: unknown;
}

const TOKEN_KEY = 'token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private apiUrl = `${environment.apiUrl}/users`;
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly _token = signal<string | null>(this.readValidToken());

  /** Vrai si un token valide (non expiré) est présent. */
  public readonly isLoggedIn = computed(() => this._token() !== null);

  constructor() {
    if (this.isBrowser) {
      // Nettoyage d'anciennes données sensibles stockées par les versions précédentes
      localStorage.removeItem('currentUser');
      this.scheduleExpiry();
    }
  }

  /** Connexion avec email et mot de passe. */
  public login(credentials: Userlogin): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        if (this.isBrowser && response?.token && AuthService.decode(response.token)) {
          localStorage.setItem(TOKEN_KEY, response.token);
          this._token.set(response.token);
          this.scheduleExpiry();
        }
      })
    );
  }

  public getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  /** Déconnexion : supprime le token et redirige éventuellement. */
  public logout(redirectTo: string | null = '/'): void {
    if (this.isBrowser) {
      localStorage.removeItem(TOKEN_KEY);
    }
    this._token.set(null);
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    if (redirectTo !== null) {
      this.router.navigateByUrl(redirectTo);
    }
  }

  /** Token courant, uniquement s'il est encore valide. */
  public getToken(): string | null {
    const token = this._token();
    if (token && !AuthService.isExpired(token)) {
      return token;
    }
    if (token) {
      this.logout(null);
    }
    return null;
  }

  public isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  private readValidToken(): string | null {
    // Pas de session pendant le rendu serveur : les pages publiques sont anonymes
    if (!this.isBrowser) {
      return null;
    }
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || AuthService.isExpired(token)) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return token;
  }

  /** Déconnecte automatiquement l'utilisateur à l'expiration du token. */
  private scheduleExpiry(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
    }
    const token = this._token();
    const exp = token ? AuthService.decode(token)?.exp : undefined;
    if (!exp) {
      return;
    }
    const delay = exp * 1000 - Date.now();
    // setTimeout est limité à ~24,8 jours
    if (delay > 0 && delay < 2_147_483_647) {
      this.expiryTimer = setTimeout(() => this.logout('/login'), delay);
    }
  }

  private static decode(token: string): JwtPayload | null {
    try {
      const part = token.split('.')[1];
      if (!part) {
        return null;
      }
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      return JSON.parse(atob(padded)) as JwtPayload;
    } catch {
      return null;
    }
  }

  private static isExpired(token: string): boolean {
    const exp = Number(AuthService.decode(token)?.exp);
    return !exp || Date.now() >= exp * 1000;
  }
}
