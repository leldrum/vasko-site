import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SetlistDetail, SetlistInput, SetlistSummary } from '../models/setlist-model';

/** API des setlists (réservée aux administrateurs). */
@Injectable({ providedIn: 'root' })
export class SetlistService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/setlists`;

  public getAll(): Observable<SetlistSummary[]> {
    return this.http.get<SetlistSummary[]>(this.apiUrl);
  }

  public get(id: number): Observable<SetlistDetail> {
    return this.http.get<SetlistDetail>(`${this.apiUrl}/${id}`);
  }

  public create(setlist: SetlistInput): Observable<SetlistDetail> {
    return this.http.post<SetlistDetail>(this.apiUrl, setlist);
  }

  /** Nom, date et concert lié (le contenu se change avec setSongs). */
  public update(id: number, setlist: Omit<SetlistInput, 'songIds'>): Observable<SetlistDetail> {
    return this.http.put<SetlistDetail>(`${this.apiUrl}/${id}`, setlist);
  }

  /** Remplace le contenu de la setlist, dans cet ordre. */
  public setSongs(id: number, songIds: number[]): Observable<SetlistDetail> {
    return this.http.put<SetlistDetail>(`${this.apiUrl}/${id}/songs`, { songIds });
  }

  public duplicate(id: number): Observable<SetlistDetail> {
    return this.http.post<SetlistDetail>(`${this.apiUrl}/${id}/duplicate`, {});
  }

  public delete(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
