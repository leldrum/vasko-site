import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { NewsletterService, NewsletterStats } from './newsletter-service';

const URL = `${environment.apiUrl}/newsletter`;

describe('NewsletterService (contrat phase 1, C)', () => {
  let service: NewsletterService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(NewsletterService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('subscribe : POST /newsletter/subscribe { email }, 202 traité comme un succès', () => {
    let message: string | undefined;
    service.subscribe('fan@example.org').subscribe(r => (message = r.message));
    const req = http.expectOne(`${URL}/subscribe`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'fan@example.org' });
    req.flush({ message: 'Vérifiez votre boîte mail.' }, { status: 202, statusText: 'Accepted' });
    expect(message).toBe('Vérifiez votre boîte mail.');
  });

  it('confirm : POST /newsletter/confirm { token }', () => {
    service.confirm('abc').subscribe();
    const req = http.expectOne(`${URL}/confirm`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ token: 'abc' });
    req.flush({});
  });

  it('confirm : un 400 (jeton invalide) remonte en erreur', () => {
    let status = 0;
    service.confirm('perime').subscribe({ error: e => (status = e.status) });
    http.expectOne(`${URL}/confirm`).flush({ message: 'Lien invalide' }, { status: 400, statusText: 'Bad Request' });
    expect(status).toBe(400);
  });

  it('unsubscribe : POST /newsletter/unsubscribe { token }', () => {
    service.unsubscribe('xyz').subscribe();
    const req = http.expectOne(`${URL}/unsubscribe`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ token: 'xyz' });
    req.flush({});
  });

  it('stats : GET /newsletter/stats', () => {
    let stats: NewsletterStats | undefined;
    service.stats().subscribe(s => (stats = s));
    const req = http.expectOne(`${URL}/stats`);
    expect(req.request.method).toBe('GET');
    req.flush({ confirmed: 12, pending: 3 });
    expect(stats).toEqual({ confirmed: 12, pending: 3 });
  });
});
