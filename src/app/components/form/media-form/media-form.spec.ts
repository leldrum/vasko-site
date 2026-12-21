import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../../testing/test-providers';

import { MediaForm } from './media-form';

describe('MediaForm', () => {
  let component: MediaForm;
  let fixture: ComponentFixture<MediaForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MediaForm],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(MediaForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
