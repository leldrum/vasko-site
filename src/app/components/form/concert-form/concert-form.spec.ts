import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../../testing/test-providers';

import { ConcertForm } from './concert-form';

describe('ConcertForm', () => {
  let component: ConcertForm;
  let fixture: ComponentFixture<ConcertForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConcertForm],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConcertForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
