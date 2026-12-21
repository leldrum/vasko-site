import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { Galerie } from './galerie';

describe('Galerie', () => {
  let component: Galerie;
  let fixture: ComponentFixture<Galerie>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Galerie],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Galerie);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
