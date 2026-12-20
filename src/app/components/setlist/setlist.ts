import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule, TableRowReorderEvent } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { SelectButtonModule } from 'primeng/selectbutton';
import { DatePickerModule } from 'primeng/datepicker';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { SongService } from '../../services/song-service';
import { GUITAR_TYPE_LABELS, GuitarType, Song, SongInput } from '../../models/song-model';
import { NotificationService } from '../toasts/notification-service';
import { downloadSetlistPdf } from './setlist-pdf';

@Component({
  selector: 'app-setlist',
  imports: [
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    FloatLabelModule,
    SelectButtonModule,
    DatePickerModule,
    TagModule,
    ToolbarModule,
    TooltipModule,
    MessageModule
  ],
  templateUrl: './setlist.html',
  styleUrl: './setlist.css'
})
export class Setlist implements OnInit {
  private songService = inject(SongService);
  private notification = inject(NotificationService);
  private confirmation = inject(ConfirmationService);
  private fb = inject(FormBuilder);

  protected readonly songs = signal<Song[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly savingOrder = signal(false);

  protected readonly guitarOptions = (Object.keys(GUITAR_TYPE_LABELS) as GuitarType[]).map(value => ({
    value,
    label: GUITAR_TYPE_LABELS[value]
  }));

  // --- Formulaire chanson (ajout / modification) ---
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

  // --- Export PDF ---
  protected readonly pdfDialogVisible = signal(false);
  protected readonly pdfGenerating = signal(false);
  protected pdfTitle = 'Setlist';
  protected pdfDate: Date | null = null;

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
        this.songs.set([...songs].sort((a, b) => a.position - b.position));
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger la setlist.');
        this.loading.set(false);
      }
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  // ---------- Ajout / modification ----------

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

    const current = this.editing();
    const request = current ? this.songService.update(current.id, payload) : this.songService.create(payload);

    this.saving.set(true);
    request.subscribe({
      next: saved => {
        this.songs.update(list =>
          current ? list.map(s => (s.id === saved.id ? saved : s)) : [...list, saved]
        );
        this.notification.success(current ? 'Chanson modifiée.' : 'Chanson ajoutée en fin de setlist.');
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
      message: `Supprimer « ${song.title} » de la setlist ?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger', icon: 'pi pi-trash' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () =>
        this.songService.delete(song.id).subscribe({
          next: () => {
            this.songs.update(list => list.filter(s => s.id !== song.id).map((s, i) => ({ ...s, position: i })));
            this.notification.success('Chanson supprimée.');
          },
          error: err => this.notification.error(err.error?.message || 'Suppression impossible.')
        })
    });
  }

  // ---------- Réordonnancement ----------

  /** Appelé après un glisser-déposer : p-table a déjà réordonné le tableau. */
  protected onRowReorder(event: TableRowReorderEvent): void {
    if (event.dragIndex === event.dropIndex) {
      return;
    }
    this.persistOrder();
  }

  /** Déplacement au clavier / boutons (accessibilité et mobile). */
  protected move(index: number, delta: -1 | 1): void {
    const target = index + delta;
    const list = [...this.songs()];
    if (target < 0 || target >= list.length) {
      return;
    }
    [list[index], list[target]] = [list[target], list[index]];
    this.songs.set(list);
    this.persistOrder();
  }

  private persistOrder(): void {
    // Le tableau de p-table est muté sur place : on repart d'une copie fraîche
    const ordered = [...this.songs()];
    const previous = ordered.map(s => s.id);
    this.songs.set(ordered.map((s, i) => ({ ...s, position: i })));

    this.savingOrder.set(true);
    this.songService.reorder(ordered.map(s => s.id)).subscribe({
      next: songs => {
        this.songs.set([...songs].sort((a, b) => a.position - b.position));
        this.savingOrder.set(false);
      },
      error: err => {
        this.savingOrder.set(false);
        this.notification.error(err.error?.message || "L'ordre n'a pas pu être enregistré, rechargement de la setlist.");
        // On recharge l'état serveur pour ne pas afficher un ordre faux
        if (previous.length) {
          this.load();
        }
      }
    });
  }

  // ---------- PDF ----------

  protected openPdf(): void {
    this.pdfDialogVisible.set(true);
  }

  protected async generatePdf(): Promise<void> {
    if (this.songs().length === 0) {
      return;
    }
    this.pdfGenerating.set(true);
    try {
      await downloadSetlistPdf(this.songs(), { title: this.pdfTitle, date: this.pdfDate });
      this.pdfDialogVisible.set(false);
    } catch {
      this.notification.error('La génération du PDF a échoué.');
    } finally {
      this.pdfGenerating.set(false);
    }
  }
}
