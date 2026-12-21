/**
 * Concerts historiques (avant la gestion par l'API).
 * Les nouveaux concerts se créent depuis l'administration.
 * Inclus dans le code pour être disponibles au pré-rendu, sans requête réseau.
 */
export interface ArchiveConcert {
  id: number;
  nom: string;
  lieu: string;
  date: string;
  description: string;
  image: string | null;
  lienMaps: string | null;
  type: string;
}

export const ARCHIVE_CONCERTS: ArchiveConcert[] = [
  {
    "id": 1,
    "nom": "Lycée Jules Verne",
    "lieu": "Mondeville",
    "date": "2015-06-21T20:30:00",
    "description": "Notre première scène, devant 50 spectateurs. 3 chansons jouées.",
    "image": null,
    "lienMaps": null,
    "type": "fete-musique"
  },
  {
    "id": 2,
    "nom": "Festival d'Émieville",
    "lieu": "Émieville",
    "date": "2017-07-15T21:00:00",
    "description": "Sur la grande scène du festival, devant 1000 personnes.",
    "image": null,
    "lienMaps": null,
    "type": "festivals"
  },
  {
    "id": 3,
    "nom": "Fête de la musique d'Argentan",
    "lieu": "Argentan",
    "date": "2024-06-21T20:30:00",
    "description": "Fête de la musique d'Argentan : le premier concert depuis la reformation du groupe.",
    "image": null,
    "lienMaps": null,
    "type": "fete-musique"
  },
  {
    "id": 4,
    "nom": "Fête de la musique d'Esquay-Notre-Dame",
    "lieu": "Esquay-Notre-Dame",
    "date": "2024-06-22T20:30:00",
    "description": "Le lendemain de la fête de la musique, à Esquay-Notre-Dame.",
    "image": null,
    "lienMaps": null,
    "type": "fete-musique"
  },
  {
    "id": 5,
    "nom": "Soirée Rock à Moult",
    "lieu": "Moult",
    "date": "2024-12-01T20:30:00",
    "description": "Soirée rock à Moult pour finir l'année.",
    "image": null,
    "lienMaps": null,
    "type": "soiree"
  },
  {
    "id": 6,
    "nom": "Concert à Mondeville",
    "lieu": "Mondeville",
    "date": "2025-01-30T20:30:00",
    "description": "Premier concert de 2025, à Mondeville.",
    "image": null,
    "lienMaps": null,
    "type": "soiree"
  },
  {
    "id": 7,
    "nom": "Fête de la musique de May-sur-Orne",
    "lieu": "May-sur-Orne",
    "date": "2025-06-21T20:30:00",
    "description": "Fête de la musique à May-sur-Orne.",
    "image": null,
    "lienMaps": null,
    "type": "fete-musique"
  },
  {
    "id": 8,
    "nom": "Concert à Pont-Audemer",
    "lieu": "Pont-Audemer",
    "date": "2025-07-12T20:30:00",
    "description": "Soirée rock italien à Pont-Audemer.",
    "image": null,
    "lienMaps": null,
    "type": "soiree"
  },
  {
    "id": 9,
    "nom": "Soirée Rock à Moult",
    "lieu": "Moult",
    "date": "2025-12-03T20:30:00",
    "description": "Retour à Moult pour la soirée de fin d'année.",
    "image": null,
    "lienMaps": null,
    "type": "soiree"
  },
  {
    "id": 10,
    "nom": "Fête de la musique d'Argences",
    "lieu": "Argences",
    "date": "2026-06-21T20:30:00",
    "description": "Fête de la musique à Argences.",
    "image": null,
    "lienMaps": "https://maps.app.goo.gl/DNuxG6UBrrDvTutTA",
    "type": "fete-musique"
  },
  {
    "id": 11,
    "nom": "Concert au BacBam de Moult",
    "lieu": "Moult",
    "date": "2026-09-26T20:30:00",
    "description": "Soirée rock au BacBam de Moult, avec VASKO et nos amis d'OldBack.",
    "image": null,
    "lienMaps": "https://maps.app.goo.gl/Zy8Q8ncFfww2MhbZ7",
    "type": "soiree"
  }
];
