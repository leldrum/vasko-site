import { Injectable, inject, signal } from '@angular/core';
import { RehearsalService } from '../services/rehearsal-service';
import { Rehearsal } from '../models/rehearsal-model';

@Injectable({ providedIn: 'root' })
export class RehearsalStore {
  private rehearsalService = inject(RehearsalService);

  private _rehearsals = signal<Rehearsal[]>([]);
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  rehearsals = this._rehearsals.asReadonly();
  loading = this._loading.asReadonly();
  error = this._error.asReadonly();

  public getAllRehearsals(): void {
    this._loading.set(true);
    this._error.set(null);
    this.rehearsalService.getAll().subscribe({
      next: data => {
        this._rehearsals.set(Array.isArray(data) ? data : []);
        this._loading.set(false);
      },
      error: () => {
        this._error.set('Impossible de charger les répétitions.');
        this._loading.set(false);
      }
    });
  }

  public remove(id: number): void {
    this._rehearsals.update(list => list.filter(r => r.id !== id));
  }
}
