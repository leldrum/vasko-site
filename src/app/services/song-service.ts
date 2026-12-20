import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Song, SongInput } from '../models/song-model';

/** API de la setlist (réservée aux administrateurs). */
@Injectable({ providedIn: 'root' })
export class SongService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/songs`;

  public getAll(): Observable<Song[]> {
    return this.http.get<Song[]>(this.apiUrl);
  }

  public create(song: SongInput): Observable<Song> {
    return this.http.post<Song>(this.apiUrl, song);
  }

  public update(id: number, song: SongInput): Observable<Song> {
    return this.http.put<Song>(`${this.apiUrl}/${id}`, song);
  }

  public delete(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  /** Enregistre l'ordre complet de la setlist. */
  public reorder(ids: number[]): Observable<Song[]> {
    return this.http.put<Song[]>(`${this.apiUrl}/order`, { ids });
  }
}
