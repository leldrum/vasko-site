import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { SetlistService } from '../../../services/setlist-service';
import { ConcertStore } from '../../../stores/concert-store';
import { SetlistDetail } from '../../../models/setlist-model';
import { NotificationService } from '../../toasts/notification-service';
import { parseDate, toIsoDate } from '../../../utils/date';

/** Informations modifiables d'une setlist (création ou modification). */
export interface SetlistInfo {
  id: number;
  name: string;
  date: string | null;
  concertId: number | null;
}

/**
 * Fenêtre de création / modification d'une setlist : nom, date et concert lié.
 * Le contenu (les chansons) se gère dans l'écran de la setlist.
 */
@Component({
  selector: 'app-setlist-info-dialog',
  imports: [ReactiveFormsModule, ButtonModule, DialogModule, InputTextModule, FloatLabelModule, DatePickerModule, SelectModule, MessageModule],
  templateUrl: './setlist-info-dialog.html'
})
export class SetlistInfoDialog {
  private setlistService = inject(SetlistService);
  private notification = inject(NotificationService);
  protected concertStore = inject(ConcertStore);

  readonly visible = model(false);
  /** Setlist à modifier ; null pour en créer une. */
  readonly setlist = input<SetlistInfo | null>(null);
  readonly saved = output<SetlistDetail>();

  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    date: [null as Date | null],
    concertId: [null as number | null]
  });

  /** Concerts proposés, du plus récent au plus ancien. */
  protected readonly concertOptions = computed(() =>
    this.concertStore
      .concerts()
      .map(c => {
        const date = parseDate(c.date, c.time);
        return {
          id: c.id,
          label: `${date ? date.toLocaleDateString('fr-FR') + ' — ' : ''}${c.title}`,
          title: c.title,
          date
        };
      })
      .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
  );

  constructor() {
    // Réinitialise le formulaire à chaque ouverture (seuls visible et setlist sont suivis)
    effect(() => {
      if (!this.visible()) {
        return;
      }
      const s = this.setlist();
      untracked(() => {
        this.form.reset({
          name: s?.name ?? '',
          date: s?.date ? parseDate(s.date) : null,
          concertId: s?.concertId ?? null
        });
        this.concertStore.load();
      });
    });
  }

  protected invalidName(): boolean {
    const c = this.form.controls.name;
    return c.invalid && c.touched;
  }

  /** Choisir un concert pré-remplit le nom et la date s'ils sont vides. */
  protected onConcertChange(id: number | null): void {
    const concert = this.concertOptions().find(c => c.id === id);
    if (!concert) {
      return;
    }
    if (!this.form.controls.name.value?.trim()) {
      this.form.controls.name.setValue(concert.title.slice(0, 120));
    }
    if (!this.form.controls.date.value && concert.date) {
      this.form.controls.date.setValue(concert.date);
    }
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload = {
      name: (v.name ?? '').trim(),
      date: toIsoDate(v.date),
      concertId: v.concertId ?? null
    };
    if (!payload.name) {
      this.form.controls.name.setErrors({ required: true });
      this.form.controls.name.markAsTouched();
      return;
    }

    const current = this.setlist();
    const request = current
      ? this.setlistService.update(current.id, payload)
      : this.setlistService.create({ ...payload, songIds: [] });

    this.saving.set(true);
    request.subscribe({
      next: detail => {
        this.saving.set(false);
        this.notification.success(current ? 'Setlist modifiée.' : 'Setlist créée.');
        this.visible.set(false);
        this.saved.emit(detail);
      },
      error: err => {
        this.saving.set(false);
        this.notification.error(err.error?.message || "Erreur lors de l'enregistrement de la setlist.");
      }
    });
  }
}
