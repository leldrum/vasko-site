import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { Membres } from './membres';

describe('Membres', () => {
  let component: Membres;
  let fixture: ComponentFixture<Membres>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Membres],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Membres);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
