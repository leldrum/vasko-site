import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateUserInput, UserRole, UserSummary } from '../models/user-model';

/** Gestion des comptes (routes réservées aux administrateurs, sauf changePassword). */
@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  public getAll(): Observable<UserSummary[]> {
    return this.http.get<UserSummary[]>(this.apiUrl);
  }

  public create(user: CreateUserInput): Observable<UserSummary> {
    return this.http.post<UserSummary>(this.apiUrl, user);
  }

  public updateRole(id: number, role: UserRole): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${this.apiUrl}/${id}/role`, { role });
  }

  public resetPassword(id: number, password: string): Observable<UserSummary> {
    return this.http.put<UserSummary>(`${this.apiUrl}/${id}/password`, { password });
  }

  public delete(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  public changeOwnPassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/me/password`, { currentPassword, newPassword });
  }
}

/** Mot de passe provisoire aléatoire (sans caractères ambigus). */
export function generateTemporaryPassword(length = 14): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#%*?';
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, v => chars[v % chars.length]).join('');
}
