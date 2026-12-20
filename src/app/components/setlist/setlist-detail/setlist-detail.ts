import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule, TableRowReorderEvent } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { DatePickerModule } from 'primeng/datepicker';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { SetlistService } from '../../../services/setlist-service';
import { SongService } from '../../../services/song-service';
import { SetlistDetail as SetlistDetailModel, SetlistSong } from '../../../models/setlist-model';
import { GUITAR_TYPE_LABELS, Song, compareSongTitles } from '../../../models/song-model';
import { NotificationService } from '../../toasts/notification-service';
import { parseDate } from '../../../utils/date';
import { downloadSetlistPdf } from '../setlist-pdf';
import { SetlistInfo, SetlistInfoDialog } from '../setlist-info-dialog/setlist-info-dialog';

/** Écran d'une setlist (/admin/setlist/:id) : ordre des chansons, ajout, export PDF. */
@Component({
  selector: 'app-setlist-detail',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    ButtonModule,
    TableModule,
    DialogModule,
    InputTextModule,
    FloatLabelModule,
    DatePickerModule,
    MultiSelectModule,
    TagModule,
    TooltipModule,
    MessageModule,
    SkeletonModule,
    SetlistInfoDialog
  ],
  templateUrl: './setlist-detail.html',
  styleUrl: './setlist-detail.css'
})
export class SetlistDetail {
  private setlistService = inject(SetlistService);
  private songService = inject(SongService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  /** Identifiant lu dans l'URL. */
  readonly id = input.required<string>();

  protected readonly setlist = signal<SetlistDetailModel | null>(null);
  protected readonly songs = signal<SetlistSong[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly date = computed(() => parseDate(this.setlist()?.date));
  protected readonly guitarCount = computed(() => {
    const list = this.songs();
    return {
      jackson: list.filter(s => s.guitarType === 'JACKSON').length,
      berta: list.filter(s => s.guitarType === 'GROSSE_BERTA').length
    };
  });

  // --- Informations (nom, date, concert) ---
  protected readonly infoVisible = signal(false);
  protected readonly info = computed<SetlistInfo | null>(() => {
    const s = this.setlist();
    return s ? { id: s.id, name: s.name, date: s.date, concertId: s.concertId } : null;
  });

  // --- Ajout depuis le répertoire ---
  protected readonly addVisible = signal(false);
  protected readonly repertoire = signal<Song[]>([]);
  protected readonly repertoireLoading = signal(false);
  protected selectedToAdd: number[] = [];
  protected readonly available = computed(() => {
    const inSetlist = new Set(this.songs().map(s => s.songId));
    return this.repertoire().filter(s => !inSetlist.has(s.id));
  });

  // --- Export PDF ---
  protected readonly pdfVisible = signal(false);
  protected readonly pdfGenerating = signal(false);
  protected pdfTitle = '';
  protected pdfDate: Date | null = null;

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.load(id));
    });
  }

  protected guitarLabel(song: SetlistSong): string {
    return GUITAR_TYPE_LABELS[song.guitarType] ?? song.guitarType;
  }

  protected settings(song: SetlistSong): string {
    return [
      song.guitarSetting ? `Guitare : ${song.guitarSetting}` : '',
      song.vocalSetting ? `Chant : ${song.vocalSetting}` : '',
      song.bassSetting ? `Basse : ${song.bassSetting}` : ''
    ]
      .filter(Boolean)
      .join(' · ');
  }

  protected reload(): void {
    this.load(Number(this.id()));
  }

  private load(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      this.loading.set(false);
      this.loadError.set('Setlist introuvable.');
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    this.setlistService.get(id).subscribe({
      next: detail => {
        this.apply(detail);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.loadError.set(err.status === 404 ? 'Setlist introuvable.' : 'Impossible de charger la setlist.');
      }
    });
  }

  private apply(detail: SetlistDetailModel): void {
    this.setlist.set(detail);
    this.songs.set([...(detail.songs ?? [])].sort((a, b) => a.position - b.position));
  }

  // ---------- Ordre ----------

  /** Après un glisser-déposer : p-table a déjà réordonné le tableau sur place. */
  protected onRowReorder(event: TableRowReorderEvent): void {
    if (event.dragIndex === event.dropIndex) {
      return;
    }
    this.persist([...this.songs()].map(s => s.songId));
  }

  /** Déplacement avec les boutons ↑ / ↓ (clavier, mobile). */
  protected move(index: number, delta: -1 | 1): void {
    const list = [...this.songs()];
    const target = index + delta;
    if (target < 0 || target >= list.length) {
      return;
    }
    [list[index], list[target]] = [list[target], list[index]];
    this.songs.set(list);
    this.persist(list.map(s => s.songId));
  }

  protected removeSong(song: SetlistSong): void {
    const ids = this.songs()
      .filter(s => s.songId !== song.songId)
      .map(s => s.songId);
    this.persist(ids, `« ${song.title} » retirée de la setlist.`);
  }

  /** Enregistre le contenu complet de la setlist dans l'ordre donné. */
  private persist(songIds: number[], successMessage?: string): void {
    const s = this.setlist();
    if (!s) {
      return;
    }
    this.saving.set(true);
    this.setlistService.setSongs(s.id, songIds).subscribe({
      next: detail => {
        this.apply(detail);
        this.saving.set(false);
        if (successMessage) {
          this.notification.success(successMessage);
        }
      },
      error: err => {
        this.saving.set(false);
        this.notification.error(err.error?.message || "La setlist n'a pas pu être enregistrée, rechargement.");
        this.reload();
      }
    });
  }

  // ---------- Ajout ----------

  protected openAdd(): void {
    this.selectedToAdd = [];
    this.addVisible.set(true);
    this.repertoireLoading.set(true);
    this.songService.getAll().subscribe({
      next: songs => {
        this.repertoire.set([...songs].sort(compareSongTitles));
        this.repertoireLoading.set(false);
      },
      error: () => {
        this.repertoireLoading.set(false);
        this.notification.error('Impossible de charger le répertoire.');
      }
    });
  }

  protected addSelected(): void {
    if (this.selectedToAdd.length === 0) {
      return;
    }
    // Ajout en fin de setlist, dans l'ordre du répertoire
    const chosen = new Set(this.selectedToAdd);
    const added = this.available().filter(s => chosen.has(s.id)).map(s => s.id);
    const count = added.length;
    this.addVisible.set(false);
    this.persist(
      [...this.songs().map(s => s.songId), ...added],
      `${count} chanson${count > 1 ? 's' : ''} ajoutée${count > 1 ? 's' : ''}.`
    );
  }

  // ---------- Informations ----------

  protected onInfoSaved(detail: SetlistDetailModel): void {
    this.apply(detail);
  }

  protected duplicate(): void {
    const s = this.setlist();
    if (!s) {
      return;
    }
    this.saving.set(true);
    this.setlistService.duplicate(s.id).subscribe({
      next: copy => {
        this.saving.set(false);
        this.notification.success('Copie créée.');
        this.router.navigate(['/admin/setlist', copy.id]);
      },
      error: err => {
        this.saving.set(false);
        this.notification.error(err.error?.message || 'Duplication impossible.');
      }
    });
  }

  // ---------- PDF ----------

  protected openPdf(): void {
    const s = this.setlist();
    this.pdfTitle = s?.name ?? 'Setlist';
    this.pdfDate = this.date();
    this.pdfVisible.set(true);
  }

  protected async generatePdf(): Promise<void> {
    if (this.songs().length === 0) {
      return;
    }
    this.pdfGenerating.set(true);
    try {
      await downloadSetlistPdf(this.songs(), { title: this.pdfTitle, date: this.pdfDate });
      this.pdfVisible.set(false);
    } catch {
      this.notification.error('La génération du PDF a échoué.');
    } finally {
      this.pdfGenerating.set(false);
    }
  }
}
