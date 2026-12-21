import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { TextareaModule } from 'primeng/textarea';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { RehearsalFormService } from '../services/rehearsal-form-service';
import { RehearsalService } from '../../../services/rehearsal-service';
import { NotificationService } from '../../toasts/notification-service';
import { RehearsalStore } from '../../../stores/rehearsal-store';
import { parseDate, toApiDate } from '../../../utils/date';

@Component({
  selector: 'app-reahearsal-form',
  imports: [ReactiveFormsModule, RouterLink, CardModule, DatePickerModule, TextareaModule, ButtonModule, FloatLabelModule, MessageModule, SkeletonModule],
  templateUrl: './reahearsal-form.html',
  styleUrl: './reahearsal-form.css'
})
export class ReahearsalForm {
  private rehearsalService = inject(RehearsalService);
  private notification = inject(NotificationService);
  private rehearsalStore = inject(RehearsalStore);
  private router = inject(Router);

  /** Identifiant lu dans l'URL (/modification/repette/:id) ; absent en création. */
  readonly id = input<string>();
  protected readonly editId = computed(() => {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  protected readonly loadingRehearsal = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly form = inject(RehearsalFormService).createForm({});
  protected readonly isLoading = signal(false);

  constructor() {
    effect(() => {
      const id = this.editId();
      if (id !== null) {
        untracked(() => this.loadRehearsal(id));
      }
    });
  }

  private loadRehearsal(id: number): void {
    this.loadingRehearsal.set(true);
    this.loadError.set(null);
    this.rehearsalService.get(id).subscribe({
      next: r => {
        // L'API attend et renvoie "dd-MM-yyyy"
        this.form.reset({ date: toApiDate(parseDate(r.date)) ?? '', description: r.description ?? '' });
        this.loadingRehearsal.set(false);
      },
      error: err => {
        this.loadingRehearsal.set(false);
        this.loadError.set(err.status === 404 ? 'Répétition introuvable.' : 'Impossible de charger la répétition.');
      }
    });
  }

  protected resetForm(): void {
    const id = this.editId();
    if (id !== null) {
      this.loadRehearsal(id);
    } else {
      this.form.reset();
    }
  }

  protected invalid(field: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[field];
    return ctrl.invalid && ctrl.touched;
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Veuillez remplir les champs correctement.');
      return;
    }

    this.isLoading.set(true);
    const value = this.form.getRawValue();

    const payload = { ...value, description: value.description.trim() };
    const id = this.editId();

    (id !== null ? this.rehearsalService.update(id, payload) : this.rehearsalService.create(payload)).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.rehearsalStore.getAllRehearsals();
        if (id !== null) {
          this.notification.success('Répétition modifiée.');
          this.router.navigateByUrl('/admin');
        } else {
          this.notification.success('Répétition créée avec succès !');
          this.form.reset();
        }
      },
      error: err => {
        this.notification.error(err.error?.message || (id !== null ? 'Erreur lors de la modification.' : 'Erreur lors de la création.'));
        this.isLoading.set(false);
      }
    });
  }
}
