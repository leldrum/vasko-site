import { GUITAR_TYPE_LABELS, SongInput } from '../../models/song-model';

export interface SetlistPdfOptions {
  title: string;
  date: Date | null;
}

/** Ligne du PDF : chanson du répertoire ou d'une setlist. */
export type SetlistPdfSong = SongInput;

/**
 * Génère et télécharge le PDF de la setlist, dans l'ordre affiché.
 * jsPDF est chargé à la demande pour ne pas alourdir le site.
 */
export async function downloadSetlistPdf(songs: SetlistPdfSong[], options: SetlistPdfOptions): Promise<void> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const title = options.title.trim() || 'Setlist';
  const dateLabel = options.date
    ? options.date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('VASKO', 14, 18);
  doc.setFontSize(16);
  doc.text(title, 14, 27);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    [dateLabel, `${songs.length} chanson${songs.length > 1 ? 's' : ''}`].filter(Boolean).join('  |  '),
    pageWidth - 14,
    18,
    { align: 'right' }
  );

  autoTable(doc, {
    startY: 33,
    head: [['N°', 'Chanson', 'Guitare', 'Réglage guitare', 'Réglage chant', 'Réglage basse']],
    body: songs.map((s, i) => [
      String(i + 1),
      s.title,
      GUITAR_TYPE_LABELS[s.guitarType] ?? s.guitarType,
      s.guitarSetting ?? '',
      s.vocalSetting ?? '',
      s.bassSetting ?? ''
    ]),
    theme: 'grid',
    styles: { fontSize: 12, cellPadding: 3, valign: 'middle', lineColor: [60, 60, 60], lineWidth: 0.2 },
    headStyles: { fillColor: [20, 20, 20], textColor: [255, 254, 3], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 244, 245] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 70, fontStyle: 'bold', fontSize: 14 },
      2: { cellWidth: 32 }
    },
    didDrawPage: data => {
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(`Page ${data.pageNumber}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 8, { align: 'right' });
      doc.setTextColor(0);
    }
  });

  const d = options.date;
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = d ? `-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '';
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`vasko-${slug || 'setlist'}${datePart}.pdf`);
}
