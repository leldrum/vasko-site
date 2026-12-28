import { buildMosaic, emptyCells } from './mosaic';

describe('mosaic', () => {
  const landscape = (n: number) => Array<boolean>(n).fill(false);

  it('compte les cases vides de la grille', () => {
    expect(emptyCells(['large', 'normal', 'normal'], 3)).toBe(0);
    expect(emptyCells(['large', 'normal', 'normal', 'normal'], 4)).toBe(1);
    expect(emptyCells(['tall', 'normal', 'normal'], 4)).toBe(4);
  });

  it('remplit toute la grille quel que soit le nombre de médias horizontaux', () => {
    for (let n = 2; n <= 40; n++) {
      for (const columns of [[4, 3], [2]]) {
        const { cols, sizes } = buildMosaic(landscape(n), columns);
        expect(sizes.length).toBe(n);
        expect(emptyCells(sizes, cols)).withContext(`${n} médias, ${cols} colonnes`).toBe(0);
      }
    }
  });

  it('remplit la grille avec une vidéo verticale en deuxième position', () => {
    for (let n = 2; n <= 40; n++) {
      for (const columns of [[4, 3], [2]]) {
        const { cols, sizes } = buildMosaic([false, true, ...landscape(n - 1)], columns);
        expect(emptyCells(sizes, cols)).withContext(`${n} médias + 1 vertical, ${cols} colonnes`).toBe(0);
      }
    }
  });

  it('garde la tuile en hauteur quand la grille le permet, comme pour 9 médias et 1 vertical', () => {
    expect(buildMosaic([false, true, ...landscape(8)], [4, 3]).sizes[1]).toBe('tall');
    expect(buildMosaic([false, true, ...landscape(8)], [2]).sizes[1]).toBe('tall');
  });

  it('un média seul occupe sa propre colonne', () => {
    expect(buildMosaic([false], [4, 3])).toEqual({ cols: 1, sizes: ['normal'] });
  });
});
