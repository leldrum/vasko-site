import { BookingFact } from '../../data/booking-info';

export interface BookingPdfContent {
  facts: BookingFact[];
  /** Derniers concerts, une ligne chacun. */
  concerts: string[];
  videoUrl: string;
  siteUrl: string;
  email: string | null;
}

const BLACK = '#0b0b0a';
const YELLOW = '#fffe03';
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 16;
const LABEL_WIDTH = 48;

/** jsPDF ne lit pas le WebP : l'image du site est convertie en JPEG sur fond noir. */
async function toJpeg(src: string): Promise<{ data: string; ratio: number }> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = BLACK;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  return { data: canvas.toDataURL('image/jpeg', 0.88), ratio: canvas.height / canvas.width };
}

/** Fiche d'une page pour les organisateurs. jsPDF est chargé à la demande. */
export async function createBookingPdf(content: BookingPdfContent): Promise<Blob> {
  const [{ jsPDF }, logo, photo] = await Promise.all([
    import('jspdf'),
    toJpeg('images/logo.webp'),
    toJpeg('images/groupe-telethon.webp')
  ]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setProperties({ title: 'VASKO, fiche organisateur' });

  // Photo sur toute la largeur, puis bandeau noir avec le logo
  const photoHeight = PAGE_WIDTH * photo.ratio;
  doc.addImage(photo.data, 'JPEG', 0, 0, PAGE_WIDTH, photoHeight);
  doc.setFillColor(BLACK);
  doc.rect(0, photoHeight, PAGE_WIDTH, 30, 'F');
  const logoWidth = 58;
  doc.addImage(logo.data, 'JPEG', MARGIN, photoHeight + 5.5, logoWidth, logoWidth * logo.ratio);
  doc.setTextColor('#ffffff').setFont('helvetica', 'bold').setFontSize(13);
  doc.text(['Le rock de Vasco Rossi,', 'en live en Normandie'], PAGE_WIDTH - MARGIN, photoHeight + 13.5, { align: 'right' });

  let y = photoHeight + 43;
  doc.setTextColor(BLACK);

  const row = (label: string, lines: string[]) => {
    doc.setFontSize(11).setFont('helvetica', 'normal');
    const wrapped = lines.flatMap(l => doc.splitTextToSize(l, PAGE_WIDTH - MARGIN * 2 - LABEL_WIDTH) as string[]);
    doc.setFont('helvetica', 'bold').text(label, MARGIN, y);
    doc.setFont('helvetica', 'normal').text(wrapped, MARGIN + LABEL_WIDTH, y, { lineHeightFactor: 1.35 });
    y += wrapped.length * 5.3 + 3.7;
  };

  content.facts.forEach(f => row(f.label, f.lines));
  if (content.concerts.length > 0) {
    row('Derniers concerts', content.concerts);
  }

  // Contact, toujours en bas de page
  const top = PAGE_HEIGHT - 42;
  doc.setFillColor(YELLOW).rect(0, top, PAGE_WIDTH, 42, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(16).text('Réserver VASKO', MARGIN, top + 13);
  doc.setFont('helvetica', 'normal').setFontSize(11);
  const bookingUrl = `${content.siteUrl}/reserver`;
  doc.textWithLink(bookingUrl.replace('https://', ''), MARGIN, top + 22, { url: bookingUrl });
  if (content.email) {
    doc.textWithLink(content.email, MARGIN, top + 29, { url: `mailto:${content.email}` });
  }
  doc.setFont('helvetica', 'bold');
  doc.textWithLink('Voir le groupe en vidéo', PAGE_WIDTH - MARGIN, top + 22, { url: content.videoUrl, align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(10);
  doc.textWithLink(content.videoUrl.replace('https://', ''), PAGE_WIDTH - MARGIN, top + 29, { url: content.videoUrl, align: 'right' });

  return doc.output('blob');
}
