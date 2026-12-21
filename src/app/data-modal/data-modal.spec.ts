import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../testing/test-providers';

import { DataModal } from './data-modal';

describe('DataModal', () => {
  let component: DataModal;
  let fixture: ComponentFixture<DataModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataModal],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(DataModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
