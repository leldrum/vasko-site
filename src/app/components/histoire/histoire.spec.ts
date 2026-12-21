import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { Histoire } from './histoire';

describe('Histoire', () => {
  let component: Histoire;
  let fixture: ComponentFixture<Histoire>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Histoire],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Histoire);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
