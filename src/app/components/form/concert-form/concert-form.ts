import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CardModule } from 'primeng/card';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { DividerModule } from 'primeng/divider';
import { SkeletonModule } from 'primeng/skeleton';
import { ConcertFormService } from '../services/concert-form-service';
import { NotificationService } from '../../toasts/notification-service';
import { ConcertService } from '../../../services/concert-service';
import { ConcertStore } from '../../../stores/concert-store';
import { concertType } from '../../../models/enum/concertType';
import { Concert } from '../../../models/concert-model';
import { parseDate, toApiDate } from '../../../utils/date';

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
    DividerModule,
    SkeletonModule
  ],
  templateUrl: './concert-form.html',
  styleUrl: './concert-form.css'
})
export class ConcertForm {
  private concertFormService = inject(ConcertFormService);
  private notification = inject(NotificationService);
  private concertService = inject(ConcertService);
  private concertStore = inject(ConcertStore);
  private router = inject(Router);

  /** Identifiant lu dans l'URL (/modification/concert/:id) ; absent en création. */
  readonly id = input<string>();
  protected readonly editId = computed(() => {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  protected readonly loadingConcert = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly form = this.concertFormService.createForm({});
  protected readonly isLoading = signal(false);

  constructor() {
    effect(() => {
      const id = this.editId();
      if (id !== null) {
        untracked(() => this.loadConcert(id));
      }
    });
  }

  /** Remplit le formulaire avec le concert à modifier. */
  private loadConcert(id: number): void {
    this.loadingConcert.set(true);
    this.loadError.set(null);
    this.concertService.get(id).subscribe({
      next: concert => {
        this.fill(concert);
        this.loadingConcert.set(false);
      },
      error: err => {
        this.loadingConcert.set(false);
        this.loadError.set(err.status === 404 ? 'Concert introuvable.' : 'Impossible de charger le concert.');
      }
    });
  }

  private fill(c: Concert): void {
    const descriptions = (Array.isArray(c.description) ? c.description : [c.description]).filter(
      (d): d is string => typeof d === 'string'
    );
    this.descriptions.clear();
    (descriptions.length ? descriptions : ['']).slice(0, 10).forEach(d =>
      this.descriptions.push(this.concertFormService.createDescriptionControl(d))
    );
    const time = parseDate(c.date, c.time);
    this.form.patchValue({
      title: c.title ?? '',
      // L'API attend et renvoie "dd-MM-yyyy" et "HH:mm"
      date: toApiDate(parseDate(c.date)) ?? '',
      time: time ? `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}` : '',
      city: c.city ?? '',
      address: c.address ?? '',
      link_maps: c.link_maps ?? '',
      type: c.type
    });
    this.form.markAsPristine();
  }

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
    const id = this.editId();
    if (id !== null) {
      this.loadConcert(id);
      return;
    }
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

    const payload = {
      ...value,
      title: value.title.trim(),
      city: value.city.trim(),
      address: value.address.trim(),
      link_maps: value.link_maps.trim(),
      description: value.description.map(d => d.trim()).filter(Boolean)
    };
    const id = this.editId();

    (id !== null ? this.concertService.update(id, payload) : this.concertService.create(payload)).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.concertStore.load(true);
        if (id !== null) {
          this.notification.success('Concert modifié.');
          this.router.navigateByUrl('/admin');
        } else {
          this.notification.success('Concert créé avec succès !');
          this.resetForm();
        }
      },
      error: err => {
        this.notification.error(err.error?.message || (id !== null ? 'Erreur lors de la modification.' : 'Erreur lors de la création.'));
        this.isLoading.set(false);
      }
    });
  }
}
