import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { fakeJwt, inSeconds } from '../../testing/test-providers';
import { AuthService } from './auth-service';

const USERS = `${environment.apiUrl}/users`;
const adminUser = { id: 1, name: 'Martin', firstName: 'Alice', mail: 'a@vasko.fr', role: 'ADMIN' as const, mustChangePassword: false };
const memberUser = { id: 2, name: 'Durand', firstName: 'Bob', mail: 'b@vasko.fr', role: 'MEMBER' as const, mustChangePassword: false };

/** Laisse passer le microtask du constructeur (relecture du profil). */
const flushMicrotasks = () => new Promise<void>(resolve => setTimeout(resolve));

describe('AuthService', () => {
  let http: HttpTestingController;
  let router: Router;

  function setup(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http?.verify();
    localStorage.clear();
  });

  describe('au démarrage', () => {
    it('sans token : déconnecté, aucun appel à l\'API', async () => {
      const auth = setup();
      await flushMicrotasks();
      expect(auth.isLoggedIn()).toBeFalse();
      expect(auth.isAdmin()).toBeFalse();
      expect(auth.getToken()).toBeNull();
      http.expectNone(`${USERS}/me`);
    });

    it('ignore et supprime un token expiré', async () => {
      localStorage.setItem('token', fakeJwt(inSeconds(-60)));
      localStorage.setItem('profile', JSON.stringify({ firstName: 'Alice', role: 'ADMIN', mustChangePassword: false }));
      const auth = setup();
      await flushMicrotasks();
      expect(auth.isLoggedIn()).toBeFalse();
      expect(auth.isAdmin()).toBeFalse();
      expect(auth.profile()).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
      http.expectNone(`${USERS}/me`);
    });

    it('ignore un token sans date d\'expiration ou illisible', async () => {
      localStorage.setItem('token', fakeJwt(undefined));
      expect(setup().isLoggedIn()).toBeFalse();
      TestBed.resetTestingModule();
      localStorage.setItem('token', 'pas-un-jwt');
      expect(setup().isLoggedIn()).toBeFalse();
      await flushMicrotasks();
    });

    it('token valide : connecté, profil stocké repris puis relu depuis l\'API', async () => {
      localStorage.setItem('token', fakeJwt(inSeconds(3600)));
      localStorage.setItem('profile', JSON.stringify({ firstName: 'Bob', role: 'MEMBER', mustChangePassword: false }));
      const auth = setup();
      expect(auth.isLoggedIn()).toBeTrue();
      expect(auth.isAdmin()).toBeFalse();

      await flushMicrotasks();
      // Le rôle a changé côté serveur : le profil relu fait foi
      http.expectOne(`${USERS}/me`).flush(adminUser);
      expect(auth.isAdmin()).toBeTrue();
      expect(JSON.parse(localStorage.getItem('profile')!).role).toBe('ADMIN');
    });

    it('refuse un profil stocké au rôle inconnu', async () => {
      localStorage.setItem('token', fakeJwt(inSeconds(3600)));
      localStorage.setItem('profile', JSON.stringify({ firstName: 'X', role: 'SUPERADMIN' }));
      const auth = setup();
      expect(auth.profile()).toBeNull();
      expect(auth.isAdmin()).toBeFalse();
      await flushMicrotasks();
      http.expectOne(`${USERS}/me`).flush('', { status: 500, statusText: 'Erreur' });
      // Échec de relecture : pas d'élévation de droits, session conservée
      expect(auth.isAdmin()).toBeFalse();
      expect(auth.isLoggedIn()).toBeTrue();
    });

    it('supprime l\'ancienne clé currentUser', async () => {
      localStorage.setItem('currentUser', '{"password":"x"}');
      setup();
      await flushMicrotasks();
      expect(localStorage.getItem('currentUser')).toBeNull();
    });
  });

  describe('login', () => {
    it('stocke le token et le profil renvoyés', () => {
      const auth = setup();
      const token = fakeJwt(inSeconds(3600));
      auth.login({ mail: 'a@vasko.fr', password: 'secret' }).subscribe();

      const req = http.expectOne(`${USERS}/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ mail: 'a@vasko.fr', password: 'secret' });
      req.flush({ token, user: { ...adminUser, mustChangePassword: true, mediaCount: 0 } });

      expect(auth.isLoggedIn()).toBeTrue();
      expect(auth.getToken()).toBe(token);
      expect(localStorage.getItem('token')).toBe(token);
      expect(auth.profile()).toEqual({ firstName: 'Alice', role: 'ADMIN', mustChangePassword: true });
      expect(auth.isAdmin()).toBeTrue();
      expect(auth.mustChangePassword()).toBeTrue();
    });

    it('ne stocke pas un token illisible', () => {
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: 'abc', user: adminUser });
      expect(auth.isLoggedIn()).toBeFalse();
      expect(localStorage.getItem('token')).toBeNull();
      expect(auth.isAdmin()).toBeFalse();
    });

    it('membre connecté : isAdmin faux', () => {
      const auth = setup();
      auth.login({ mail: 'b@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(3600)), user: memberUser });
      expect(auth.isLoggedIn()).toBeTrue();
      expect(auth.isAdmin()).toBeFalse();
      expect(auth.mustChangePassword()).toBeFalse();
    });
  });

  describe('mot de passe provisoire', () => {
    it('markPasswordChanged lève l\'obligation et la persiste', () => {
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(3600)), user: { ...adminUser, mustChangePassword: true } });
      expect(auth.mustChangePassword()).toBeTrue();

      auth.markPasswordChanged();
      expect(auth.mustChangePassword()).toBeFalse();
      expect(JSON.parse(localStorage.getItem('profile')!).mustChangePassword).toBeFalse();
      expect(auth.isAdmin()).toBeTrue();
    });

    it('mustChangePassword est faux une fois déconnecté', () => {
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(3600)), user: { ...adminUser, mustChangePassword: true } });
      auth.logout(null);
      expect(auth.mustChangePassword()).toBeFalse();
    });
  });

  describe('logout', () => {
    it('efface token et profil, puis redirige', () => {
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(3600)), user: adminUser });

      auth.logout('/login');
      expect(auth.isLoggedIn()).toBeFalse();
      expect(auth.isAdmin()).toBeFalse();
      expect(auth.profile()).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
      expect(localStorage.getItem('profile')).toBeNull();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
    });

    it('redirige vers l\'accueil par défaut et pas du tout avec null', () => {
      const auth = setup();
      auth.logout();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
      (router.navigateByUrl as jasmine.Spy).calls.reset();
      auth.logout(null);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });

  describe('expiration pendant la session', () => {
    afterEach(() => jasmine.clock().uninstall());

    it('getToken déconnecte si le token a expiré depuis la connexion', () => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(2027, 0, 1, 12, 0, 0));
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(60)), user: adminUser });
      expect(auth.getToken()).not.toBeNull();

      // On avance l'horloge sans déclencher le minuteur (Date seulement)
      jasmine.clock().mockDate(new Date(2027, 0, 1, 12, 2, 0));
      expect(auth.getToken()).toBeNull();
      expect(auth.isAuthenticated()).toBeFalse();
      expect(auth.isLoggedIn()).toBeFalse();
      expect(localStorage.getItem('token')).toBeNull();
    });

    it('déconnecte automatiquement à l\'expiration et renvoie vers /login', () => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(2027, 0, 1, 12, 0, 0));
      const auth = setup();
      auth.login({ mail: 'a@vasko.fr', password: 'x' }).subscribe();
      http.expectOne(`${USERS}/login`).flush({ token: fakeJwt(inSeconds(30)), user: adminUser });

      jasmine.clock().tick(29_000);
      expect(auth.isLoggedIn()).toBeTrue();
      jasmine.clock().tick(1_500);
      expect(auth.isLoggedIn()).toBeFalse();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
    });
  });
});
