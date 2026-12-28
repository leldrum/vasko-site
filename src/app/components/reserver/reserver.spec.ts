import { TestBed } from '@angular/core/testing';
import { componentTestProviders } from '../../../testing/test-providers';
import { BOOKING_INFO, BookingInfo, bookingFacts } from '../../data/booking-info';
import { createBookingPdf } from './booking-pdf';
import { Reserver } from './reserver';

describe('Reserver', () => {
  const empty: BookingInfo = { ...BOOKING_INFO, songs: [], duration: null, technicalNeeds: [] };
  const labels = (info: BookingInfo) => bookingFacts(info).map(f => f.label);

  it('affiche la vidéo, les informations du groupe et le formulaire', () => {
    TestBed.configureTestingModule({ providers: componentTestProviders() });
    const fixture = TestBed.createComponent(Reserver);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('iframe')?.src).toContain('youtube-nocookie.com');
    expect(el.querySelectorAll('.facts dt').length).toBe(bookingFacts(BOOKING_INFO).length);
    expect(el.querySelector('#demande form')).not.toBeNull();
  });

  it('masque les informations non renseignées', () => {
    expect(labels(empty)).toEqual(['Style', 'Formation', 'Où nous jouons', 'Le groupe']);
  });

  it('affiche la durée et une ligne par besoin technique', () => {
    const info = { ...empty, duration: 'Durée de test', technicalNeeds: ['Besoin A', ' ', 'Besoin B'] };
    expect(labels(info)).toContain('Durée du concert');
    expect(bookingFacts(info).find(f => f.label === 'À prévoir sur place')?.lines).toEqual(['Besoin A', 'Besoin B']);
  });

  it('crée une fiche PDF d\'une seule page', async () => {
    const blob = await createBookingPdf({
      facts: bookingFacts({ ...BOOKING_INFO, duration: 'Durée de test', technicalNeeds: ['Besoin A', 'Besoin B', 'Besoin C'] }),
      concerts: ['01/01/2026 : Concert de test, Caen'],
      videoUrl: 'https://example.com/video',
      siteUrl: 'https://example.com',
      email: 'test@example.com'
    });
    const pdf = await blob.text();
    expect(pdf.startsWith('%PDF-')).toBeTrue();
    expect(pdf.match(/\/Type \/Page\b(?!s)/g)?.length).toBe(1);
  });
});
