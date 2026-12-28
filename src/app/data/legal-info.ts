/**
 * Informations légales affichées sur les pages « Mentions légales » et « Confidentialité ».
 * Une valeur `null` n'est pas encore connue : elle s'affiche « à compléter » et la page
 * reste en noindex. Ne renseigner que des informations confirmées par le groupe.
 */
export interface LegalInfo {
  /** Association ou personne qui édite le site (nom exact). */
  publisherName: string | null;
  /** Ex. : « Association loi 1901 », « Particulier ». */
  publisherStatus: string | null;
  /** Siège de l'association, ou domicile pour une personne. */
  publisherAddress: string | null;
  publisherPhone: string | null;
  /** Président de l'association, ou la personne qui édite le site. */
  publicationDirector: string | null;
  /** Adresse de contact, aussi utilisée pour les demandes sur les données personnelles. */
  contactEmail: string | null;
  hostName: string | null;
  hostAddress: string | null;
  hostPhone: string | null;
  /** Durée de conservation, dans la boîte mail du groupe, des messages de contact et de réservation. */
  contactRetention: string | null;
}

export const LEGAL_INFO: LegalInfo = {
  publisherName: 'VASKO',
  publisherStatus: 'Association',
  publisherAddress: '2 rue Jules Louis Rame, 14370 Moult-Chicheboville',
  publisherPhone: '06 83 14 80 21',
  publicationDirector: "Frédéric Ravida, président de l'association",
  contactEmail: 'contact.vasko.music@gmail.com',
  hostName: 'IONOS SARL',
  hostAddress: '7 place de la Gare, 57200 Sarreguemines',
  hostPhone: '09 70 80 89 11',
  contactRetention: 'trois ans au maximum après notre dernier échange'
};

/** Vrai si toutes les valeurs demandées sont renseignées. */
export function isComplete(info: LegalInfo, keys: readonly (keyof LegalInfo)[]): boolean {
  return keys.every(key => !!info[key]?.trim());
}
