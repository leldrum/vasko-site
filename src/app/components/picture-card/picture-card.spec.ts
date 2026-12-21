import { ComponentFixture, TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';

import { PictureCard } from './picture-card';

describe('PictureCard', () => {
  let component: PictureCard;
  let fixture: ComponentFixture<PictureCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PictureCard],
      providers: componentTestProviders()
    })
    .compileComponents();

    fixture = TestBed.createComponent(PictureCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('imageSrc', 'images/test.jpg');
    fixture.detectChanges();
  });

  it('se crée avec ses dépendances', () => {
    expect(component).toBeTruthy();
  });
});
