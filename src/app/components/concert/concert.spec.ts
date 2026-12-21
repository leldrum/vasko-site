import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { Concert } from './concert';

describe('Concert', () => {
  let component: Concert;
  let fixture: ComponentFixture<Concert>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Concert],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(Concert);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
