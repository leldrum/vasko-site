import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../../testing/test-providers';

import { environment } from '../../../../environments/environment';
import { MediaForm } from './media-form';

describe('MediaForm', () => {
  let component: MediaForm;
  let fixture: ComponentFixture<MediaForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MediaForm],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(MediaForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });

  describe('envoi de plusieurs fichiers', () => {
    const API = `${environment.apiUrl}/medias`;
    const photo = new File(['a'], 'photo.jpg', { type: 'image/jpeg' });
    const video = new File(['b'], 'video.mp4', { type: 'video/mp4' });
    let http: HttpTestingController;
    // Membres protégés, utilisés par le template
    let form: any;

    const posts = () => http.match(r => r.method === 'POST' && r.url === API);
    const mediaPart = async (body: FormData) => JSON.parse(await (body.get('media') as Blob).text());

    beforeEach(() => {
      http = TestBed.inject(HttpTestingController);
      form = component;
      form.currentUser = { id: 1 };
      form.form.patchValue({ concert_id: 7, description: 'Téléthon' });
      form.onSelect({ currentFiles: [photo, video] });
    });

    it('envoie les fichiers un par un, avec le type déduit de chacun', async () => {
      form.onSubmit();
      const [first, ...others] = posts();
      expect(others.length).toBe(0);
      expect(await mediaPart(first.request.body)).toEqual(jasmine.objectContaining({ type: 'PICTURE', concert: { id: 7 } }));
      first.flush({});

      const [second] = posts();
      expect(((second.request.body as FormData).get('file') as File).name).toBe('video.mp4');
      expect((await mediaPart(second.request.body)).type).toBe('VIDEO');
      second.flush({});

      expect(form.selectedFiles()).toEqual([]);
      expect(form.isLoading()).toBeFalse();
    });

    it('garde seulement les fichiers en échec pour un nouvel envoi', () => {
      form.onSubmit();
      posts()[0].flush({}, { status: 500, statusText: 'Erreur' });
      posts()[0].flush({});

      expect(form.selectedFiles()).toEqual([photo]);
      expect(form.form.getRawValue().concert_id).toBe(7);
      form.onSubmit();
      const retry = posts();
      expect(retry.length).toBe(1);
      expect(((retry[0].request.body as FormData).get('file') as File).name).toBe('photo.jpg');
    });

    it('refuse les formats non acceptés', () => {
      form.onSelect({ currentFiles: [photo, new File(['c'], 'notes.pdf', { type: 'application/pdf' })] });
      expect(form.selectedFiles()).toEqual([photo]);
    });
  });
});
