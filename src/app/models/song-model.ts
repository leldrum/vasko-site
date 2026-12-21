export type GuitarType = 'JACKSON' | 'GROSSE_BERTA';

export const GUITAR_TYPE_LABELS: Record<GuitarType, string> = {
  JACKSON: 'Jackson',
  GROSSE_BERTA: 'Grosse Berta'
};

export interface Song {
  id: number;
  title: string;
  guitarSetting: string | null;
  vocalSetting: string | null;
  bassSetting: string | null;
  guitarType: GuitarType;
  /** Ancien ordre unique, plus utilisé depuis les setlists multiples. */
  position?: number;
}

export interface SongInput {
  title: string;
  guitarSetting: string | null;
  vocalSetting: string | null;
  bassSetting: string | null;
  guitarType: GuitarType;
}

/** Tri du répertoire par titre, insensible à la casse et aux accents. */
export function compareSongTitles(a: { title: string }, b: { title: string }): number {
  return a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' });
}
