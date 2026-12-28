import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { componentTestProviders } from '../../../testing/test-providers';
import { LEGAL_INFO, LegalInfo, isComplete } from '../../data/legal-info';
import { routes } from '../../app.routes';
import { serverRoutes } from '../../app.routes.server';
import { Footer } from '../footer/footer';
import { Confidentialite } from './confidentialite/confidentialite';
import { Cookies } from './cookies/cookies';
import { MentionsLegales } from './mentions-legales/mentions-legales';

function render(component: Type<unknown>): HTMLElement {
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('Pages légales', () => {
  const initial: LegalInfo = { ...LEGAL_INFO };

  beforeEach(() => TestBed.configureTestingModule({ providers: componentTestProviders() }));
  afterEach(() => Object.assign(LEGAL_INFO, initial));

  const fill = (value: string | null) =>
    (Object.keys(LEGAL_INFO) as (keyof LegalInfo)[]).forEach(key => (LEGAL_INFO[key] = value));

  for (const page of [MentionsLegales, Confidentialite]) {
    it(`${page.name} : signale les valeurs manquantes et reste en noindex`, () => {
      fill(null);
      expect(render(page).querySelectorAll('mark').length).toBeGreaterThan(0);
      expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toContain('noindex');
    });

    it(`${page.name} : affiche les valeurs et devient indexable une fois complète`, () => {
      fill('Valeur de test');
      const el = render(page);
      expect(el.querySelector('mark')).toBeNull();
      expect(el.textContent).toContain('Valeur de test');
      expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('index, follow');
    });
  }

  it('Cookies : se crée avec ses dépendances', () => {
    expect(render(Cookies).querySelector('h1')?.textContent).toContain('Cookies');
  });

  it('une valeur vide ne compte pas comme renseignée', () => {
    expect(isComplete({ ...initial, hostName: '  ' }, ['hostName'])).toBeFalse();
  });

  it('chaque lien légal du pied de page mène à une page pré-rendue', () => {
    const links = Array.from(render(Footer).querySelectorAll('nav[aria-label="Informations légales"] a')).map(a => a.getAttribute('href')!.slice(1));
    expect(links.length).toBe(3);
    for (const path of links) {
      expect(routes.some(r => r.path === path)).withContext(path).toBeTrue();
      expect(serverRoutes.some(r => r.path === path)).withContext(path).toBeTrue();
    }
  });
});
