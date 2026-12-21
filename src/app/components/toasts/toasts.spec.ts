import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { Toasts } from './toasts';

describe('Toasts', () => {
  let component: Toasts;
  let fixture: ComponentFixture<Toasts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Toasts],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Toasts);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
