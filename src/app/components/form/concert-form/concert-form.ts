import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { DividerModule } from 'primeng/divider';
import { ConcertFormService } from '../services/concert-form-service';
import { NotificationService } from '../../toasts/notification-service';
import { ConcertService } from '../../../services/concert-service';
import { ConcertStore } from '../../../stores/concert-store';
import { concertType } from '../../../models/enum/concertType';

@Component({
  selector: 'app-concert-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CardModule,
    DatePickerModule,
    TextareaModule,
    ButtonModule,
    FloatLabelModule,
    InputTextModule,
    SelectModule,
    MessageModule,
    DividerModule
  ],
  templateUrl: './concert-form.html',
  styleUrl: './concert-form.css'
})
export class ConcertForm {
  private concertFormService = inject(ConcertFormService);
  private notification = inject(NotificationService);
  private concertService = inject(ConcertService);
  private concertStore = inject(ConcertStore);

  protected readonly form = this.concertFormService.createForm({});
  protected readonly isLoading = signal(false);

  protected readonly concertTypeOptions = Object.entries(concertType).map(([key, value]) => ({
    value: key,
    label: value.charAt(0).toUpperCase() + value.slice(1)
  }));

  protected get descriptions() {
    return this.form.controls.description;
  }

  protected addDescription(): void {
    if (this.descriptions.length < 10) {
      this.descriptions.push(this.concertFormService.createDescriptionControl());
    }
  }

  protected removeDescription(index: number): void {
    this.descriptions.removeAt(index);
  }

  protected getDescriptionControl(index: number): FormControl<string> {
    return this.descriptions.at(index);
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected resetForm(): void {
    this.form.reset();
    while (this.descriptions.length > 1) {
      this.descriptions.removeAt(this.descriptions.length - 1);
    }
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Veuillez remplir les champs correctement.');
      return;
    }

    this.isLoading.set(true);
    const value = this.form.getRawValue();

    this.concertService.create({
      ...value,
      title: value.title.trim(),
      city: value.city.trim(),
      address: value.address.trim(),
      link_maps: value.link_maps.trim(),
      description: value.description.map(d => d.trim()).filter(Boolean)
    }).subscribe({
      next: () => {
        this.notification.success('Concert créé avec succès !');
        this.resetForm();
        this.isLoading.set(false);
        this.concertStore.load(true);
      },
      error: err => {
        this.notification.error(err.error?.message || 'Erreur lors de la création.');
        this.isLoading.set(false);
      }
    });
  }
}
