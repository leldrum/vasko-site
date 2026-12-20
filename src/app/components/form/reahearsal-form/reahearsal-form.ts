import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { TextareaModule } from 'primeng/textarea';
import { MessageModule } from 'primeng/message';
import { RehearsalFormService } from '../services/rehearsal-form-service';
import { RehearsalService } from '../../../services/rehearsal-service';
import { NotificationService } from '../../toasts/notification-service';

@Component({
  selector: 'app-reahearsal-form',
  imports: [ReactiveFormsModule, RouterLink, CardModule, DatePickerModule, TextareaModule, ButtonModule, FloatLabelModule, MessageModule],
  templateUrl: './reahearsal-form.html',
  styleUrl: './reahearsal-form.css'
})
export class ReahearsalForm {
  private rehearsalService = inject(RehearsalService);
  private notification = inject(NotificationService);

  protected readonly form = inject(RehearsalFormService).createForm({});
  protected readonly isLoading = signal(false);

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

    this.rehearsalService.create({ ...value, description: value.description.trim() }).subscribe({
      next: () => {
        this.notification.success('Répétition créée avec succès !');
        this.form.reset();
        this.isLoading.set(false);
      },
      error: err => {
        this.notification.error(err.error?.message || 'Erreur lors de la création.');
        this.isLoading.set(false);
      }
    });
  }
}
