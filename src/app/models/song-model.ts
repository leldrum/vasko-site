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
  position: number;
}

export interface SongInput {
  title: string;
  guitarSetting: string | null;
  vocalSetting: string | null;
  bassSetting: string | null;
  guitarType: GuitarType;
}
