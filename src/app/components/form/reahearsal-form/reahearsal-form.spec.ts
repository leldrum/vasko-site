import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../../testing/test-providers';

import { ReahearsalForm } from './reahearsal-form';

describe('ReahearsalForm', () => {
  let component: ReahearsalForm;
  let fixture: ComponentFixture<ReahearsalForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReahearsalForm],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReahearsalForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
