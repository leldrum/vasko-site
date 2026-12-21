import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../../testing/test-providers';

import { LoginForm } from './login-form';

describe('LoginForm', () => {
  let component: LoginForm;
  let fixture: ComponentFixture<LoginForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginForm],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoginForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
