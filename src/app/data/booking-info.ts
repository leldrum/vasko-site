/** Vidéo YouTube du groupe en concert (accueil, page Réserver, fiche PDF). */
export const BAND_VIDEO_ID = 'CVQGdx95ZUA';

/**
 * Ce qu'un organisateur veut savoir avant de réserver (page Réserver et fiche PDF).
 * Une valeur vide n'est pas affichée. Ne renseigner que des informations confirmées par le groupe.
 */
export interface BookingInfo {
  style: string;
  lineup: string;
  area: string;
  history: string;
  /** Titres joués en concert. */
  songs: string[];
  /** Ex. : « 1 h 30, en un ou deux sets ». */
  duration: string | null;
  /** Ce que l'organisateur doit prévoir : scène, électricité, sonorisation… Un élément par ligne. */
  technicalNeeds: string[];
}

export const BOOKING_INFO: BookingInfo = {
  style: 'Reprises de Vasco Rossi, le rockeur italien',
  lineup: '4 musiciens : chant, guitare, basse, batterie',
  area: 'Calvados et Normandie',
  history: 'Fondé en 2014, reformé fin 2023',
  songs: ['Siamo soli', 'Lo vedi'],
  duration: null,
  technicalNeeds: []
};

export interface BookingFact {
  label: string;
  /** Une ligne par élément. */
  lines: string[];
}

/** Informations renseignées, dans l'ordre d'affichage. */
export function bookingFacts(info: BookingInfo): BookingFact[] {
  const facts: BookingFact[] = [
    { label: 'Style', lines: [info.style] },
    { label: 'Formation', lines: [info.lineup] },
    { label: 'Durée du concert', lines: [info.duration ?? ''] },
    { label: 'Parmi les titres joués', lines: [info.songs.join(', ')] },
    { label: 'À prévoir sur place', lines: info.technicalNeeds },
    { label: 'Où nous jouons', lines: [info.area] },
    { label: 'Le groupe', lines: [info.history] }
  ];
  return facts
    .map(f => ({ ...f, lines: f.lines.map(l => l.trim()).filter(Boolean) }))
    .filter(f => f.lines.length > 0);
}
