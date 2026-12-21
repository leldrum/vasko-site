import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { environment } from '../../environments/environment';
import { fakeJwt, inSeconds } from '../../testing/test-providers';
import { AuthService } from '../services/auth-service';
import { NotificationService } from '../components/toasts/notification-service';
import { authInterceptor } from './auth-interceptor';

const API = environment.apiUrl;

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let notification: NotificationService;
  let router: Router;

  async function setup(token: string | null): Promise<void> {
    localStorage.clear();
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('profile', JSON.stringify({ firstName: 'Alice', role: 'ADMIN', mustChangePassword: false }));
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        MessageService
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    notification = TestBed.inject(NotificationService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    spyOn(notification, 'warn');
    spyOn(notification, 'error');
    // Relecture du profil lancée par AuthService au démarrage
    await new Promise<void>(resolve => setTimeout(resolve));
    httpMock.match(`${API}/users/me`).forEach(r =>
      r.flush({ id: 1, name: 'M', firstName: 'Alice', mail: 'a@vasko.fr', role: 'ADMIN', mustChangePassword: false }));
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('ajoute le token aux requêtes vers l\'API', async () => {
    const token = fakeJwt(inSeconds(3600));
    await setup(token);
    http.get(`${API}/concerts`).subscribe();
    const req = httpMock.expectOne(`${API}/concerts`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush([]);
  });

  it('n\'envoie jamais le token à un domaine tiers', async () => {
    await setup(fakeJwt(inSeconds(3600)));
    http.get('https://maps.googleapis.com/x').subscribe();
    http.get('data/concerts.json').subscribe();
    const ext = httpMock.expectOne('https://maps.googleapis.com/x');
    const local = httpMock.expectOne('data/concerts.json');
    expect(ext.request.headers.has('Authorization')).toBeFalse();
    expect(local.request.headers.has('Authorization')).toBeFalse();
    ext.flush({});
    local.flush([]);
  });

  it('n\'envoie pas le token à un domaine qui commence comme l\'API', async () => {
    await setup(fakeJwt(inSeconds(3600)));
    const lookalike = `${API}.evil.example/steal`;
    http.get(lookalike).subscribe();
    const req = httpMock.expectOne(lookalike);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('n\'ajoute rien sans token', async () => {
    await setup(null);
    http.get(`${API}/concerts`).subscribe();
    const req = httpMock.expectOne(`${API}/concerts`);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('n\'envoie pas un token expiré depuis la connexion', async () => {
    await setup(fakeJwt(inSeconds(60)));
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date(Date.now() + 120_000));
      http.get(`${API}/concerts`).subscribe();
      const req = httpMock.expectOne(`${API}/concerts`);
      expect(req.request.headers.has('Authorization')).toBeFalse();
      expect(auth.isLoggedIn()).toBeFalse();
      req.flush([]);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('401 de l\'API avec token : déconnexion, retour à /login et avertissement', async () => {
    await setup(fakeJwt(inSeconds(3600)));
    let status = 0;
    http.get(`${API}/songs`).subscribe({ error: e => (status = e.status) });
    httpMock.expectOne(`${API}/songs`).flush('', { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('token')).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
    expect(notification.warn).toHaveBeenCalled();
  });

  it('401 sans token (ex : mauvais mot de passe) : pas de déconnexion ni de redirection', async () => {
    await setup(null);
    http.post(`${API}/users/login`, {}).subscribe({ error: () => undefined });
    httpMock.expectOne(`${API}/users/login`).flush('', { status: 401, statusText: 'Unauthorized' });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(notification.warn).not.toHaveBeenCalled();
  });

  it('401 d\'un domaine tiers : la session est conservée', async () => {
    await setup(fakeJwt(inSeconds(3600)));
    http.get('https://other.example/x').subscribe({ error: () => undefined });
    httpMock.expectOne('https://other.example/x').flush('', { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeTrue();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('403 : message d\'erreur, session conservée, erreur propagée', async () => {
    await setup(fakeJwt(inSeconds(3600)));
    let status = 0;
    http.delete(`${API}/users/3`).subscribe({ error: e => (status = e.status) });
    httpMock.expectOne(`${API}/users/3`).flush('', { status: 403, statusText: 'Forbidden' });
    expect(status).toBe(403);
    expect(auth.isLoggedIn()).toBeTrue();
    expect(notification.error).toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
