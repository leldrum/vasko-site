import { TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';
import { ConcertView } from '../../stores/concert-store';
import { ConcertRow } from './concert-row';

describe('ConcertRow', () => {
  const concert = {
    slug: 'fete-de-la-musique-caen',
    title: 'Fête de la musique',
    city: 'Caen',
    typeLabel: 'Festival',
    descriptions: ['Avec OldBack'],
    date: new Date(2026, 5, 21, 19, 30)
  } as unknown as ConcertView;

  async function render(inputs: Record<string, unknown> = {}): Promise<HTMLElement> {
    await TestBed.configureTestingModule({ imports: [ConcertRow], providers: componentTestProviders() }).compileComponents();
    const fixture = TestBed.createComponent(ConcertRow);
    fixture.componentRef.setInput('concert', concert);
    Object.entries(inputs).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('mène à la page du concert', async () => {
    const el = await render();
    expect(el.querySelector('h3 a')?.getAttribute('href')).toBe('/concert/fete-de-la-musique-caen');
    expect(el.textContent).toContain('Avec OldBack');
    expect(el.textContent).not.toContain('19h30');
  });

  it("affiche l'heure d'un concert à venir", async () => {
    expect((await render({ upcoming: true })).textContent).toContain('19h30');
  });

  it('masque la description en version compacte', async () => {
    expect((await render({ compact: true })).textContent).not.toContain('Avec OldBack');
  });
});
