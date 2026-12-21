import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface NewsletterMessage {
  message?: string;
}

export interface NewsletterStats {
  confirmed: number;
  pending: number;
}

/** Alertes concerts par email (double confirmation, désinscription en un clic). */
@Injectable({ providedIn: 'root' })
export class NewsletterService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/newsletter`;

  /** Répond toujours 202, que l'adresse soit déjà inscrite ou non. */
  public subscribe(email: string): Observable<NewsletterMessage> {
    return this.http.post<NewsletterMessage>(`${this.apiUrl}/subscribe`, { email });
  }

  /** 200 si le jeton est valide, 400 s'il est invalide ou expiré. */
  public confirm(token: string): Observable<NewsletterMessage> {
    return this.http.post<NewsletterMessage>(`${this.apiUrl}/confirm`, { token });
  }

  public unsubscribe(token: string): Observable<NewsletterMessage> {
    return this.http.post<NewsletterMessage>(`${this.apiUrl}/unsubscribe`, { token });
  }

  /** Réservé aux administrateurs. */
  public stats(): Observable<NewsletterStats> {
    return this.http.get<NewsletterStats>(`${this.apiUrl}/stats`);
  }
}
