import { PostContent } from './social-post';

export type PostFormat = 'publication' | 'story';

interface FormatSpec {
  width: number;
  height: number;
  /** Marge basse sans texte : l'interface des stories la recouvre. */
  bottom: number;
}

export const POST_FORMATS: Record<PostFormat, FormatSpec> = {
  publication: { width: 1080, height: 1350, bottom: 72 },
  story: { width: 1080, height: 1920, bottom: 340 }
};

const YELLOW = '#fffe03';
const BLACK = '#0b0b0a';
const PAD = 72;
const LOGO_WIDTH = 340;
const TITLE_MAX = 108;
const TITLE_MIN = 44;
const TITLE_LINES = 3;

const titleFont = (size: number) => `800 expanded ${size}px Archivo, 'Arial Black', sans-serif`;
const textFont = (weight: number, size: number) => `${weight} ${size}px Archivo, Arial, sans-serif`;

/** Zone de la photo à garder pour remplir w x h sans déformer. `focus` (0 à 1) : partie gardée quand ça déborde. */
export function coverRect(imgW: number, imgH: number, w: number, h: number, focus: number) {
  const scale = Math.max(w / imgW, h / imgH);
  const sw = w / scale;
  const sh = h / scale;
  return { sx: (imgW - sw) * focus, sy: (imgH - sh) * focus, sw, sh };
}

/** Découpe un texte en lignes d'au plus `max` de large (un mot trop long garde sa ligne). */
export function wrapText(text: string, max: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    // Pas de « ! » ou « ? » seul en début de ligne
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > max && !/^[!?:;]+$/.test(word)) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return line ? [...lines, line] : lines;
}

/** Charge les graisses utilisées : le canvas ne déclenche pas le chargement des polices. */
export async function loadPostFonts(): Promise<void> {
  await Promise.all([titleFont(80), textFont(700, 44), textFont(500, 42)].map(f => document.fonts.load(f, 'Aé'))).catch(() => undefined);
}

/** Dessine le visuel : photo et logo, puis bandeau jaune avec les textes en bas. */
export function drawPost(
  canvas: HTMLCanvasElement,
  format: PostFormat,
  content: PostContent,
  photo: ImageBitmap | null,
  logo: ImageBitmap | null,
  focus: number
): void {
  const { width, height, bottom } = POST_FORMATS[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }
  const max = width - PAD * 2;
  const measure = (s: string) => ctx.measureText(s).width;

  // Titre : la plus grande taille qui tient en 3 lignes
  let size = TITLE_MAX;
  let titleLines: string[] = [];
  for (; size >= TITLE_MIN; size -= 4) {
    ctx.font = titleFont(size);
    titleLines = wrapText(content.title, max, measure);
    if (titleLines.length <= TITLE_LINES && titleLines.every(l => measure(l) <= max)) {
      break;
    }
  }

  const rows: { text: string; font: string; size: number; before: number }[] = [];
  const add = (lines: string[], font: string, lineSize: number, gap: number, lineGap: number) =>
    lines.forEach((text, i) => rows.push({ text, font, size: lineSize, before: i ? lineGap : rows.length ? gap : 0 }));
  const addText = (text: string, weight: number, lineSize: number, gap: number) => {
    ctx.font = textFont(weight, lineSize);
    add(wrapText(text, max, measure), ctx.font, lineSize, gap, 10);
  };

  addText(content.kicker, 700, 44, 0);
  add(titleLines, titleFont(size), size, 26, Math.round(size * 0.04));
  addText(content.date, 700, 44, 40);
  addText(content.place, 500, 42, 12);

  const textHeight = rows.reduce((sum, r) => sum + r.before + r.size, 0);
  const bandTop = rows.length ? Math.round(height - bottom - textHeight - 60) : height;

  // Photo
  ctx.fillStyle = BLACK;
  ctx.fillRect(0, 0, width, height);
  if (photo) {
    const { sx, sy, sw, sh } = coverRect(photo.width, photo.height, width, bandTop, focus);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, sx, sy, sw, sh, 0, 0, width, bandTop);
  }
  if (logo) {
    // En bas de la photo : en haut, il couvrirait les visages
    const logoHeight = Math.round((LOGO_WIDTH * logo.height) / logo.width);
    const logoTop = bandTop - logoHeight - 44;
    const shade = ctx.createLinearGradient(0, logoTop - 160, 0, bandTop);
    shade.addColorStop(0, 'rgba(11, 11, 10, 0)');
    shade.addColorStop(1, 'rgba(11, 11, 10, 0.85)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, logoTop - 160, width, bandTop - logoTop + 160);
    ctx.drawImage(logo, PAD, logoTop, LOGO_WIDTH, logoHeight);
  }

  // Bandeau et textes
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, bandTop, width, height - bandTop);
  ctx.fillStyle = BLACK;
  ctx.textBaseline = 'alphabetic';
  let y = bandTop + 60;
  for (const row of rows) {
    y += row.before + row.size;
    ctx.font = row.font;
    ctx.fillText(row.text, PAD, y - row.size * 0.14);
  }
}
