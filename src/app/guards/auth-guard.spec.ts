import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, isObservable, of, firstValueFrom } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthService, SessionProfile } from '../services/auth-service';
import { adminGuard, authGuard, guestGuard } from './auth-guard';

/** Faux AuthService : même logique de calcul des rôles que le vrai. */
class FakeAuth {
  authenticated = false;
  readonly profile = signal<SessionProfile | null>(null);
  /** Profil que renverra l'API lors d'une relecture. */
  serverProfile: SessionProfile | null = null;
  refreshCalls = 0;

  isAuthenticated = () => this.authenticated;
  isAdmin = () => this.authenticated && this.profile()?.role === 'ADMIN';
  mustChangePassword = () => this.authenticated && !!this.profile()?.mustChangePassword;
  refreshProfile = (): Observable<unknown> => {
    this.refreshCalls++;
    return of(this.serverProfile).pipe(tap(p => p && this.profile.set(p)));
  };
}

const admin: SessionProfile = { firstName: 'Alice', role: 'ADMIN', mustChangePassword: false };
const member: SessionProfile = { firstName: 'Bob', role: 'MEMBER', mustChangePassword: false };

describe('guards', () => {
  let auth: FakeAuth;
  let router: Router;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }]
    });
    router = TestBed.inject(Router);
  });

  const state = (url: string) => ({ url } as RouterStateSnapshot);
  const route = {} as ActivatedRouteSnapshot;

  /** Exécute le guard et résout un éventuel Observable ; renvoie true ou l'URL de redirection. */
  async function run(guard: typeof authGuard, url = '/admin'): Promise<true | string> {
    let result = TestBed.runInInjectionContext(() => guard(route, state(url)));
    if (isObservable(result)) {
      result = await firstValueFrom(result);
    }
    if (result === true) {
      return true;
    }
    if (result instanceof UrlTree) {
      return router.serializeUrl(result);
    }
    throw new Error(`Résultat de guard inattendu : ${String(result)}`);
  }

  describe('authGuard', () => {
    it('renvoie vers /login avec la page demandée si non connecté', async () => {
      expect(await run(authGuard, '/compte/mot-de-passe')).toBe('/login?redirect=%2Fcompte%2Fmot-de-passe');
    });

    it('laisse passer un membre connecté', async () => {
      auth.authenticated = true;
      auth.profile.set(member);
      expect(await run(authGuard)).toBeTrue();
    });
  });

  describe('adminGuard', () => {
    it('non connecté : /login avec redirect', async () => {
      expect(await run(adminGuard, '/admin/setlist')).toBe('/login?redirect=%2Fadmin%2Fsetlist');
    });

    it('admin connecté : accès autorisé', async () => {
      auth.authenticated = true;
      auth.profile.set(admin);
      expect(await run(adminGuard)).toBeTrue();
    });

    it('membre : accès refusé (renvoyé vers son compte)', async () => {
      auth.authenticated = true;
      auth.profile.set(member);
      expect(await run(adminGuard)).toBe('/compte/mot-de-passe');
    });

    it('admin avec mot de passe provisoire : changement imposé', async () => {
      auth.authenticated = true;
      auth.profile.set({ ...admin, mustChangePassword: true });
      expect(await run(adminGuard)).toBe('/compte/mot-de-passe');
    });

    it('profil inconnu : relu depuis l\'API avant de décider (admin)', async () => {
      auth.authenticated = true;
      auth.serverProfile = admin;
      expect(await run(adminGuard)).toBeTrue();
      expect(auth.refreshCalls).toBe(1);
    });

    it('profil inconnu relu comme membre : refusé', async () => {
      auth.authenticated = true;
      auth.serverProfile = member;
      expect(await run(adminGuard)).toBe('/compte/mot-de-passe');
    });

    it('profil inconnu et API en échec : refusé (jamais admin par défaut)', async () => {
      auth.authenticated = true;
      auth.serverProfile = null;
      expect(await run(adminGuard)).toBe('/compte/mot-de-passe');
    });

    it('profil connu : pas de relecture inutile', async () => {
      auth.authenticated = true;
      auth.profile.set(admin);
      await run(adminGuard);
      expect(auth.refreshCalls).toBe(0);
    });
  });

  describe('guestGuard', () => {
    it('laisse passer un visiteur non connecté', async () => {
      expect(await run(guestGuard, '/login')).toBeTrue();
    });

    it('renvoie un connecté vers /admin', async () => {
      auth.authenticated = true;
      auth.profile.set(admin);
      expect(await run(guestGuard, '/login')).toBe('/admin');
    });

    it('renvoie vers le changement de mot de passe s\'il est imposé', async () => {
      auth.authenticated = true;
      auth.profile.set({ ...member, mustChangePassword: true });
      expect(await run(guestGuard, '/login')).toBe('/compte/mot-de-passe');
    });
  });
});
