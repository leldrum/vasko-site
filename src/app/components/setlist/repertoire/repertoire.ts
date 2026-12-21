import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { SongService } from '../../../services/song-service';
import { GUITAR_TYPE_LABELS, GuitarType, Song, SongInput, compareSongTitles } from '../../../models/song-model';
import { NotificationService } from '../../toasts/notification-service';

/** Onglet « Répertoire » : toutes les chansons jouables, avec leurs réglages. */
@Component({
  selector: 'app-repertoire',
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    FloatLabelModule,
    SelectButtonModule,
    TagModule,
    TooltipModule,
    MessageModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './repertoire.html',
  styleUrl: './repertoire.css'
})
export class Repertoire implements OnInit {
  private songService = inject(SongService);
  private notification = inject(NotificationService);
  private confirmation = inject(ConfirmationService);
  private fb = inject(FormBuilder);

  protected readonly songs = signal<Song[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly guitarOptions = (Object.keys(GUITAR_TYPE_LABELS) as GuitarType[]).map(value => ({
    value,
    label: GUITAR_TYPE_LABELS[value]
  }));

  protected readonly dialogVisible = signal(false);
  protected readonly editing = signal<Song | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    guitarSetting: ['', Validators.maxLength(255)],
    vocalSetting: ['', Validators.maxLength(255)],
    bassSetting: ['', Validators.maxLength(255)],
    guitarType: ['JACKSON' as GuitarType, Validators.required]
  });

  protected readonly guitarCount = computed(() => {
    const list = this.songs();
    return {
      jackson: list.filter(s => s.guitarType === 'JACKSON').length,
      berta: list.filter(s => s.guitarType === 'GROSSE_BERTA').length
    };
  });

  protected guitarLabel(song: Song): string {
    return GUITAR_TYPE_LABELS[song.guitarType] ?? song.guitarType;
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.songService.getAll().subscribe({
      next: songs => {
        this.songs.set([...songs].sort(compareSongTitles));
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger le répertoire.');
        this.loading.set(false);
      }
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset({ title: '', guitarSetting: '', vocalSetting: '', bassSetting: '', guitarType: 'JACKSON' });
    this.dialogVisible.set(true);
  }

  protected openEdit(song: Song): void {
    this.editing.set(song);
    this.form.reset({
      title: song.title,
      guitarSetting: song.guitarSetting ?? '',
      vocalSetting: song.vocalSetting ?? '',
      bassSetting: song.bassSetting ?? '',
      guitarType: song.guitarType
    });
    this.dialogVisible.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const clean = (s: string) => s.trim() || null;
    const payload: SongInput = {
      title: v.title.trim(),
      guitarSetting: clean(v.guitarSetting),
      vocalSetting: clean(v.vocalSetting),
      bassSetting: clean(v.bassSetting),
      guitarType: v.guitarType
    };
    if (!payload.title) {
      this.form.controls.title.setErrors({ required: true });
      return;
    }

    const current = this.editing();
    const request = current ? this.songService.update(current.id, payload) : this.songService.create(payload);

    this.saving.set(true);
    request.subscribe({
      next: saved => {
        this.songs.update(list =>
          (current ? list.map(s => (s.id === saved.id ? saved : s)) : [...list, saved]).sort(compareSongTitles)
        );
        this.notification.success(current ? 'Chanson modifiée.' : 'Chanson ajoutée au répertoire.');
        this.saving.set(false);
        this.dialogVisible.set(false);
      },
      error: err => {
        this.notification.error(err.error?.message || "Erreur lors de l'enregistrement.");
        this.saving.set(false);
      }
    });
  }

  protected remove(song: Song): void {
    this.confirmation.confirm({
      header: 'Supprimer la chanson',
      message: `Supprimer « ${song.title} » du répertoire ? Elle sera aussi retirée de toutes les setlists.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger', icon: 'pi pi-trash' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () =>
        this.songService.delete(song.id).subscribe({
          next: () => {
            this.songs.update(list => list.filter(s => s.id !== song.id));
            this.notification.success('Chanson supprimée.');
          },
          error: err => this.notification.error(err.error?.message || 'Suppression impossible.')
        })
    });
  }
}
