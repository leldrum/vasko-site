import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { componentTestProviders } from '../../../testing/test-providers';
import { Publications } from './publications';

describe('Publications', () => {
  let fixture: ComponentFixture<Publications>;
  const caption = () => (fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement).value;

  async function open(concert?: string): Promise<void> {
    await TestBed.configureTestingModule({ imports: [Publications], providers: componentTestProviders() }).compileComponents();
    fixture = TestBed.createComponent(Publications);
    fixture.componentRef.setInput('concert', concert);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const base = { description: [], city: 'Caen', address: '', link_maps: '', type: 'SOIREE', medias: [] };
    http.expectOne(`${environment.apiUrl}/concerts`).flush([
      { ...base, id: 1, title: 'Concert futur', date: '14-02-2099', time: '20:30' },
      { ...base, id: 2, title: 'Concert passé', date: '14-02-2020', time: '20:30' }
    ]);
    http.expectOne(`${environment.apiUrl}/medias`).flush([]);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('propose le prochain concert par défaut', async () => {
    await open();
    expect(caption()).toContain('Concert futur');
  });

  it('ouvre le concert demandé dans l\'adresse', async () => {
    await open('2');
    expect(caption()).toContain('Merci Caen !');
  });

  it('un titre modifié se retrouve dans le texte', async () => {
    await open();
    const title = fixture.nativeElement.querySelector('#titre') as HTMLInputElement;
    title.value = 'Nouveau titre';
    title.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(caption()).toContain('Nouveau titre');
  });
});
