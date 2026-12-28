/** Place d'une tuile : 1 case, grande (2 × 2 cases) ou verticale (1 × 2 cases). */
export type TileSize = 'normal' | 'large' | 'tall';

export interface Mosaic {
  cols: number;
  sizes: TileSize[];
}

const SPANS: Record<TileSize, { w: number; h: number }> = {
  normal: { w: 1, h: 1 },
  large: { w: 2, h: 2 },
  tall: { w: 1, h: 2 }
};

/** Cases vides laissées par la grille CSS (`grid-auto-flow: dense`) avec ces tuiles. */
export function emptyCells(sizes: TileSize[], cols: number): number {
  const rows: boolean[][] = [];
  const free = (r: number, c: number) => !rows[r]?.[c];
  let used = 0;
  for (const size of sizes) {
    const { w, h } = SPANS[size];
    placement: for (let r = 0; ; r++) {
      for (let c = 0; c + w <= cols; c++) {
        let fits = true;
        for (let y = r; y < r + h; y++) {
          for (let x = c; x < c + w; x++) {
            fits &&= free(y, x);
          }
        }
        if (fits) {
          for (let y = r; y < r + h; y++) {
            for (let x = c; x < c + w; x++) {
              (rows[y] ??= [])[x] = true;
            }
          }
          used += w * h;
          break placement;
        }
      }
    }
  }
  return rows.length * cols - used;
}

/**
 * Choisit les tuiles à agrandir pour que la mosaïque forme un rectangle plein.
 * @param tall une entrée par média, vrai s'il est vertical
 * @param columns nombres de colonnes possibles, par ordre de préférence
 */
export function buildMosaic(tall: boolean[], columns: number[]): Mosaic {
  if (tall.length === 1) {
    return { cols: 1, sizes: ['normal'] };
  }
  const landscape = tall.flatMap((t, i) => (t ? [] : [i]));

  let best: Mosaic | null = null;
  let bestEmpty = Infinity;
  // Si les tuiles verticales empêchent de remplir la grille, elles reprennent la taille normale
  for (const keepTall of [true, false]) {
    const base = tall.map((t): TileSize => (t && keepTall ? 'tall' : 'normal'));
    for (const cols of columns) {
      for (let count = 0; count <= Math.min(3, landscape.length); count++) {
        // Grandes tuiles réparties dans la grille, sinon regroupées au début
        for (const step of [5, 1]) {
          if (count > 0 && (count - 1) * step >= landscape.length) {
            continue;
          }
          const large = new Set(landscape.filter((_, n) => n % step === 0 && n / step < count));
          const sizes = base.map((s, i): TileSize => (large.has(i) ? 'large' : s));
          const empty = emptyCells(sizes, cols);
          if (empty < bestEmpty) {
            best = { cols, sizes };
            bestEmpty = empty;
          }
        }
      }
    }
  }
  return best!;
}
