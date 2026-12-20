import { GuitarType } from './song-model';

/** Setlist telle que listée par GET /setlists. */
export interface SetlistSummary {
  id: number;
  name: string;
  /** "yyyy-MM-dd" ou null. */
  date: string | null;
  concertId: number | null;
  concertTitle: string | null;
  songCount: number;
}

/** Chanson d'une setlist, à sa position (0 = première). */
export interface SetlistSong {
  songId: number;
  position: number;
  title: string;
  guitarSetting: string | null;
  vocalSetting: string | null;
  bassSetting: string | null;
  guitarType: GuitarType;
}

/** Détail d'une setlist (GET /setlists/{id}). */
export interface SetlistDetail {
  id: number;
  name: string;
  date: string | null;
  concertId: number | null;
  concertTitle: string | null;
  songs: SetlistSong[];
}

/** Corps de POST /setlists et PUT /setlists/{id}. */
export interface SetlistInput {
  name: string;
  date: string | null;
  concertId: number | null;
  songIds?: number[];
}
