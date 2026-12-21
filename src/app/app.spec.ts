import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { componentTestProviders } from '../testing/test-providers';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: componentTestProviders()
    }).compileComponents();
  });

  it('se crée avec ses dépendances', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('affiche le lien d\'évitement vers le contenu principal', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const skip = compiled.querySelector<HTMLAnchorElement>('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#contenu');
    expect(compiled.querySelector('main#contenu')).not.toBeNull();
  });
});
