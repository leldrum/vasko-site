import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { ConcertCreate } from '../models/concert-model';
import { concertType } from '../models/enum/concertType';
import { ConcertService } from './concert-service';
import { MediaService } from './media-service';
import { RehearsalService } from './rehearsal-service';
import { SongService } from './song-service';

const API = environment.apiUrl;

/** Modification depuis /admin (contrat phase 1, D.2) : PUT existants du backend. */
describe('services de modification (PUT)', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('ConcertService.update : PUT /concerts/{id} avec dates dd-MM-yyyy et clé d\'enum', () => {
    const body: ConcertCreate = {
      title: 'Soirée au BacBam', description: ['Première partie', 'Set complet'], date: '14-02-2027',
      city: 'Caen', address: '1 rue X', link_maps: 'https://maps.example/x', time: '20:30',
      type: 'SOIREE' as concertType
    };
    TestBed.inject(ConcertService).update(3, body).subscribe();
    const req = http.expectOne(`${API}/concerts/3`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('RehearsalService.update : PUT /rehearsals/{id} { date, description }', () => {
    TestBed.inject(RehearsalService).update(8, { date: '05-01-2027', description: 'Filage' }).subscribe();
    const req = http.expectOne(`${API}/rehearsals/8`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ date: '05-01-2027', description: 'Filage' });
    req.flush({});
  });

  it('MediaService.update : PUT /medias/{id} en JSON (pas de fichier)', () => {
    const body = { type: 'PICTURE', description: 'Photo de scène', concert: { id: 3 }, rehearsal: null };
    TestBed.inject(MediaService).update(12, body).subscribe();
    const req = http.expectOne(`${API}/medias/12`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    expect(req.request.body instanceof FormData).toBeFalse();
    req.flush({});
  });

  it('MediaService.create : POST multipart avec la partie JSON "media" et le fichier', async () => {
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    const media = { rehearsal_id: null, concert_id: null, user_id: null as never, type: 'PICTURE' as never, description: 'd' };
    TestBed.inject(MediaService).create(media, file).subscribe();
    const req = http.expectOne(`${API}/medias`);
    expect(req.request.method).toBe('POST');
    const form = req.request.body as FormData;
    expect(form instanceof FormData).toBeTrue();
    const part = form.get('media') as Blob;
    expect(part.type).toBe('application/json');
    expect(JSON.parse(await part.text())).toEqual(media);
    expect((form.get('file') as File).name).toBe('photo.jpg');
    req.flush({});
  });

  it('SongService.update : PUT /songs/{id}', () => {
    const song = { title: 'Albachiara', guitarSetting: 'Drop D', vocalSetting: null, bassSetting: null, guitarType: 'JACKSON' as const };
    TestBed.inject(SongService).update(7, song).subscribe();
    const req = http.expectOne(`${API}/songs/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(song);
    req.flush({});
  });

  it('SongService.delete : DELETE /songs/{id}, réponse texte', () => {
    TestBed.inject(SongService).delete(7).subscribe();
    const req = http.expectOne(`${API}/songs/7`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.responseType).toBe('text');
    req.flush('ok');
  });
});
