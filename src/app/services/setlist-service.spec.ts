import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { SetlistDetail } from '../models/setlist-model';
import { SetlistService } from './setlist-service';

const URL = `${environment.apiUrl}/setlists`;
const detail: SetlistDetail = {
  id: 1, name: 'Concert BacBam', date: '2027-02-14', concertId: 3, concertTitle: 'Soirée au BacBam',
  songs: [{ songId: 7, position: 0, title: 'Albachiara', guitarSetting: null, vocalSetting: null, bassSetting: null, guitarType: 'JACKSON' }]
};

describe('SetlistService (contrat phase 1, A)', () => {
  let service: SetlistService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SetlistService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('getAll : GET /setlists', () => {
    let count = -1;
    service.getAll().subscribe(l => (count = l.length));
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, name: 'A', date: null, concertId: null, concertTitle: null, songCount: 0 }]);
    expect(count).toBe(1);
  });

  it('get : GET /setlists/{id}', () => {
    let result: SetlistDetail | undefined;
    service.get(1).subscribe(d => (result = d));
    const req = http.expectOne(`${URL}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(detail);
    expect(result).toEqual(detail);
  });

  it('create : POST /setlists avec { name, date, concertId, songIds }', () => {
    service.create({ name: 'Nouvelle', date: '2027-03-01', concertId: null, songIds: [3, 1, 2] }).subscribe();
    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Nouvelle', date: '2027-03-01', concertId: null, songIds: [3, 1, 2] });
    req.flush(detail, { status: 201, statusText: 'Created' });
  });

  it('update : PUT /setlists/{id} avec { name, date, concertId } seulement', () => {
    service.update(5, { name: 'Renommée', date: null, concertId: 3 }).subscribe();
    const req = http.expectOne(`${URL}/5`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'Renommée', date: null, concertId: 3 });
    expect('songIds' in req.request.body).toBeFalse();
    req.flush(detail);
  });

  it('setSongs : PUT /setlists/{id}/songs avec { songIds } dans l\'ordre donné', () => {
    service.setSongs(5, [9, 4, 7]).subscribe();
    const req = http.expectOne(`${URL}/5/songs`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ songIds: [9, 4, 7] });
    req.flush(detail);
  });

  it('setSongs accepte une setlist vidée', () => {
    service.setSongs(5, []).subscribe();
    const req = http.expectOne(`${URL}/5/songs`);
    expect(req.request.body).toEqual({ songIds: [] });
    req.flush({ ...detail, songs: [] });
  });

  it('duplicate : POST /setlists/{id}/duplicate', () => {
    service.duplicate(5).subscribe();
    const req = http.expectOne(`${URL}/5/duplicate`);
    expect(req.request.method).toBe('POST');
    req.flush(detail, { status: 201, statusText: 'Created' });
  });

  it('delete : DELETE /setlists/{id}, réponse texte', () => {
    let body = '';
    service.delete(5).subscribe(t => (body = t));
    const req = http.expectOne(`${URL}/5`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.responseType).toBe('text');
    req.flush('Setlist supprimée');
    expect(body).toBe('Setlist supprimée');
  });
});
