import { Concert } from "./concert-model";
import { mediaType } from "./enum/mediaType";
import { User } from "./user-model";
import { Rehearsal } from "./rehearsal-model";

export interface Media {
  id: number;
  rehearsal_id: number;
  concert_id: number;
  user_id: number;
  type: mediaType;
  description: string;
  url: string;
  filename: string;
  originalFilename: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  /** Miniature JPEG (600 px max) ; null si le média n'est pas une image. */
  thumbnailUrl?: string | null;
  /** Rattachements tels que renvoyés par l'API (objets partiels). */
  concert?: { id: number; title?: string; date?: string; time?: string; city?: string } | null;
  rehearsal?: { id: number; date?: string; description?: string } | null;
}

/** Corps de PUT /medias/{id}. */
export interface MediaUpdate {
  type: string;
  description: string;
  concert: { id: number } | null;
  rehearsal: { id: number } | null;
}

export interface MediaCreate {
  rehearsal_id: Rehearsal | null;
  concert_id: Concert | null;
  user_id: User;
  type: mediaType;
  description: string;
}