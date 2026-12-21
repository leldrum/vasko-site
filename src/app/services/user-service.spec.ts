import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { UserService, generateTemporaryPassword } from './user-service';

const URL = `${environment.apiUrl}/users`;

describe('UserService', () => {
  let service: UserService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('getAll : GET /users', () => {
    service.getAll().subscribe();
    expect(http.expectOne(URL).request.method).toBe('GET');
  });

  it('create : POST /users avec le rôle choisi', () => {
    const input = { name: 'Durand', firstName: 'Bob', mail: 'b@vasko.fr', password: 'Prov1soire!', role: 'MEMBER' as const };
    service.create(input).subscribe();
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(input);
    req.flush({});
  });

  it('updateRole : PUT /users/{id}/role { role }', () => {
    service.updateRole(4, 'ADMIN').subscribe();
    const req = http.expectOne(`${URL}/4/role`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ role: 'ADMIN' });
    req.flush({});
  });

  it('updateRole : le refus du serveur (dernier admin) remonte en erreur', () => {
    let status = 0;
    service.updateRole(1, 'MEMBER').subscribe({ error: e => (status = e.status) });
    http.expectOne(`${URL}/1/role`).flush({ message: 'Dernier administrateur' }, { status: 409, statusText: 'Conflict' });
    expect(status).toBe(409);
  });

  it('resetPassword : PUT /users/{id}/password { password }', () => {
    service.resetPassword(4, 'Nouveau1!').subscribe();
    const req = http.expectOne(`${URL}/4/password`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ password: 'Nouveau1!' });
    req.flush({});
  });

  it('delete : DELETE /users/{id}, réponse texte', () => {
    service.delete(4).subscribe();
    const req = http.expectOne(`${URL}/4`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.responseType).toBe('text');
    req.flush('ok');
  });

  it('changeOwnPassword : PUT /users/me/password { currentPassword, newPassword }', () => {
    service.changeOwnPassword('ancien', 'nouveau').subscribe();
    const req = http.expectOne(`${URL}/me/password`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ currentPassword: 'ancien', newPassword: 'nouveau' });
    req.flush({ message: 'ok' });
  });
});

describe('generateTemporaryPassword', () => {
  it('respecte la longueur demandée (14 par défaut)', () => {
    expect(generateTemporaryPassword().length).toBe(14);
    expect(generateTemporaryPassword(20).length).toBe(20);
  });

  it('n\'utilise pas de caractères ambigus (0, O, 1, l, I)', () => {
    const sample = Array.from({ length: 50 }, () => generateTemporaryPassword(30)).join('');
    expect(sample).not.toMatch(/[0O1lI]/);
    expect(sample).toMatch(/^[A-Za-z2-9!@#%*?]+$/);
  });

  it('produit des valeurs différentes à chaque appel', () => {
    const set = new Set(Array.from({ length: 20 }, () => generateTemporaryPassword()));
    expect(set.size).toBe(20);
  });
});
