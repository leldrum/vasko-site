import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, tap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { User, UserRole, UserSummary, Userlogin } from '../models/user-model';

interface LoginResponse {
  token?: string;
  user?: UserSummary;
}

interface JwtPayload {
  exp?: number;
  sub?: string;
  [key: string]: unknown;
}

/** Infos d'affichage du compte connecté (aucune donnée sensible). */
export interface SessionProfile {
  firstName: string;
  role: UserRole;
  mustChangePassword: boolean;
}

const TOKEN_KEY = 'token';
const PROFILE_KEY = 'profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  /** Faux pendant le pré-rendu (build) : pas de localStorage, pages publiques anonymes. */
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private apiUrl = `${environment.apiUrl}/users`;
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly _token = signal<string | null>(this.readValidToken());
  private readonly _profile = signal<SessionProfile | null>(this._token() ? this.readProfile() : null);

  /** Vrai si un token valide (non expiré) est présent. */
  public readonly isLoggedIn = computed(() => this._token() !== null);
  public readonly profile = this._profile.asReadonly();
  /** Les droits réels sont vérifiés par l'API : ceci ne sert qu'à l'affichage. */
  public readonly isAdmin = computed(() => this.isLoggedIn() && this._profile()?.role === 'ADMIN');
  public readonly mustChangePassword = computed(() => this.isLoggedIn() && !!this._profile()?.mustChangePassword);

  constructor() {
    if (!this.isBrowser) {
      return;
    }
    // Nettoyage d'anciennes données stockées par les versions précédentes
    localStorage.removeItem('currentUser');
    this.scheduleExpiry();
    // Session ouverte avant cette version, ou rôle modifié depuis : on relit le profil
    if (this._token()) {
      // Différé : l'intercepteur HTTP injecte AuthService, pas pendant sa construction
      queueMicrotask(() => this.refreshProfile().subscribe());
    }
  }

  /** Connexion avec email et mot de passe. */
  public login(credentials: Userlogin): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        if (this.isBrowser && response?.token && AuthService.decode(response.token)) {
          localStorage.setItem(TOKEN_KEY, response.token);
          this._token.set(response.token);
          if (response.user) {
            this.setProfile({
              firstName: response.user.firstName,
              role: response.user.role,
              mustChangePassword: !!response.user.mustChangePassword
            });
          }
          this.scheduleExpiry();
        }
      })
    );
  }

  public getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  /** Relit le rôle et l'état du mot de passe depuis l'API. */
  public refreshProfile(): Observable<User | null> {
    return this.getCurrentUser().pipe(
      tap(user =>
        this.setProfile({
          firstName: user.firstName,
          role: user.role,
          mustChangePassword: !!user.mustChangePassword
        })
      ),
      catchError(() => of(null))
    );
  }

  /** À appeler après un changement de mot de passe réussi. */
  public markPasswordChanged(): void {
    const p = this._profile();
    if (p) {
      this.setProfile({ ...p, mustChangePassword: false });
    }
  }

  /** Déconnexion : supprime le token et redirige éventuellement. */
  public logout(redirectTo: string | null = '/'): void {
    if (this.isBrowser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(PROFILE_KEY);
    }
    this._token.set(null);
    this._profile.set(null);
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

  private setProfile(profile: SessionProfile): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    this._profile.set(profile);
  }

  private readProfile(): SessionProfile | null {
    if (!this.isBrowser) {
      return null;
    }
    try {
      const raw = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null');
      if (raw && (raw.role === 'ADMIN' || raw.role === 'MEMBER')) {
        return {
          firstName: String(raw.firstName ?? ''),
          role: raw.role,
          mustChangePassword: !!raw.mustChangePassword
        };
      }
    } catch {
      // profil illisible : relu depuis l'API au démarrage
    }
    return null;
  }

  private readValidToken(): string | null {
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
