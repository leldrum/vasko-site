import { Component, OnInit, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { SetlistService } from '../../services/setlist-service';
import { SetlistDetail, SetlistSummary } from '../../models/setlist-model';
import { NotificationService } from '../toasts/notification-service';
import { parseDate } from '../../utils/date';
import { Repertoire } from './repertoire/repertoire';
import { SetlistInfo, SetlistInfoDialog } from './setlist-info-dialog/setlist-info-dialog';

type Onglet = 'setlists' | 'repertoire';

/** Page /admin/setlist : liste des setlists et répertoire des chansons. */
@Component({
  selector: 'app-setlist',
  imports: [
    RouterLink,
    DatePipe,
    ButtonModule,
    TableModule,
    TabsModule,
    TagModule,
    TooltipModule,
    MessageModule,
    Repertoire,
    SetlistInfoDialog
  ],
  templateUrl: './setlist.html',
  styleUrl: './setlist.css'
})
export class Setlist implements OnInit {
  private setlistService = inject(SetlistService);
  private notification = inject(NotificationService);
  private confirmation = inject(ConfirmationService);
  private router = inject(Router);

  /** Onglet ouvert, lu dans l'URL (?onglet=repertoire). */
  readonly onglet = input<string>();
  protected readonly tab = signal<Onglet>('setlists');

  protected readonly setlists = signal<SetlistSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly busyId = signal<number | null>(null);

  protected readonly dialogVisible = signal(false);
  protected readonly editing = signal<SetlistInfo | null>(null);

  constructor() {
    effect(() => this.tab.set(this.onglet() === 'repertoire' ? 'repertoire' : 'setlists'));
  }

  ngOnInit(): void {
    this.load();
  }

  protected toDate(date: string | null): Date | null {
    return parseDate(date);
  }

  protected onTabChange(value: string | number | undefined): void {
    const tab: Onglet = value === 'repertoire' ? 'repertoire' : 'setlists';
    this.tab.set(tab);
    this.router.navigate([], {
      queryParams: { onglet: tab === 'repertoire' ? 'repertoire' : null },
      replaceUrl: true
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.setlistService.getAll().subscribe({
      next: list => {
        this.setlists.set(Array.isArray(list) ? list : []);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger les setlists.');
        this.loading.set(false);
      }
    });
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.dialogVisible.set(true);
  }

  protected openEdit(s: SetlistSummary): void {
    this.editing.set({ id: s.id, name: s.name, date: s.date, concertId: s.concertId });
    this.dialogVisible.set(true);
  }

  protected onSaved(detail: SetlistDetail): void {
    if (this.editing()) {
      this.load();
    } else {
      // Nouvelle setlist : on ouvre directement son écran pour y ajouter des chansons
      this.router.navigate(['/admin/setlist', detail.id]);
    }
  }

  protected duplicate(s: SetlistSummary): void {
    this.busyId.set(s.id);
    this.setlistService.duplicate(s.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.notification.success(`Setlist « ${s.name} » dupliquée.`);
        this.load();
      },
      error: err => {
        this.busyId.set(null);
        this.notification.error(err.error?.message || 'Duplication impossible.');
      }
    });
  }

  protected remove(s: SetlistSummary): void {
    this.confirmation.confirm({
      header: 'Supprimer la setlist',
      message: `Supprimer la setlist « ${s.name} » ? Les chansons restent dans le répertoire.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger', icon: 'pi pi-trash' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () =>
        this.setlistService.delete(s.id).subscribe({
          next: () => {
            this.setlists.update(list => list.filter(x => x.id !== s.id));
            this.notification.success('Setlist supprimée.');
          },
          error: err => this.notification.error(err.error?.message || 'Suppression impossible.')
        })
    });
  }
}
