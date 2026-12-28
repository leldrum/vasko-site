import { Component, OnInit, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, concatMap, finalize, from, map, of } from 'rxjs';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { FileSelectEvent, FileUpload, FileUploadModule } from 'primeng/fileupload';
import { MediaService } from '../../../services/media-service';
import { NotificationService } from '../../toasts/notification-service';
import { MediaFormService } from '../services/media-form-service';
import { mediaType } from '../../../models/enum/mediaType';
import { AuthService } from '../../../services/auth-service';
import { ConcertStore } from '../../../stores/concert-store';
import { RehearsalStore } from '../../../stores/rehearsal-store';
import { MediaStore } from '../../../stores/media-store';
import { User } from '../../../models/user-model';
import { Media, MediaUpdate } from '../../../models/media-model';

/** Taille maximale d'un fichier (octets). */
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const ACCEPTED_MIME: Record<string, string> = {
  PICTURE: 'image/jpeg,image/png,image/webp,image/gif',
  VIDEO: 'video/mp4,video/webm,video/quicktime',
  AUDIO: 'audio/mpeg,audio/mp4,audio/wav,audio/ogg'
};

/** Type de média (clé de l'enum) déduit du fichier ; null si le format n'est pas accepté. */
function typeOfFile(file: File): string | null {
  return Object.keys(ACCEPTED_MIME).find(type => ACCEPTED_MIME[type].split(',').includes(file.type)) ?? null;
}

type LinkTarget = 'concert' | 'repetition';

@Component({
  selector: 'app-media-form',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    CardModule,
    ButtonModule,
    FloatLabelModule,
    InputTextModule,
    SelectModule,
    SelectButtonModule,
    MessageModule,
    FileUploadModule,
    SkeletonModule
  ],
  templateUrl: './media-form.html',
  styleUrl: './media-form.css'
})
export class MediaForm implements OnInit {
  private mediaService = inject(MediaService);
  private notification = inject(NotificationService);
  private authService = inject(AuthService);
  private mediaStore = inject(MediaStore);
  private router = inject(Router);

  /** Identifiant lu dans l'URL (/modification/media/:id) ; absent en création. */
  readonly id = input<string>();
  protected readonly editId = computed(() => {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  protected readonly loadingMedia = signal(false);
  protected readonly loadError = signal<string | null>(null);
  /** Fichier du média modifié (il ne peut pas être remplacé). */
  protected readonly currentFile = signal<string | null>(null);

  protected concertStore = inject(ConcertStore);
  protected rehearsalStore = inject(RehearsalStore);

  private readonly uploader = viewChild<FileUpload>('fileUploader');

  protected readonly form = inject(MediaFormService).createForm({});
  protected readonly isLoading = signal(false);
  /** Fichiers à envoyer ; après un envoi partiel, seuls les échecs y restent. */
  protected readonly selectedFiles = signal<File[]>([]);
  /** Avancement de l'envoi en cours. */
  protected readonly progress = signal<{ current: number; total: number } | null>(null);
  protected readonly target = signal<LinkTarget>('concert');
  private currentUser: User | null = null;

  protected readonly maxFileSize = MAX_FILE_SIZE;
  protected readonly accept = Object.values(ACCEPTED_MIME).join(',');
  protected readonly targetOptions = [
    { label: 'Concert', value: 'concert' as LinkTarget, icon: 'pi pi-star' },
    { label: 'Répétition', value: 'repetition' as LinkTarget, icon: 'pi pi-headphones' }
  ];
  protected readonly mediaTypeOptions = Object.entries(mediaType).map(([key, value]) => ({
    value: key,
    label: value.charAt(0).toUpperCase() + value.slice(1)
  }));

  constructor() {
    effect(() => {
      const id = this.editId();
      if (id !== null) {
        untracked(() => this.loadMedia(id));
      }
    });
  }

  private loadMedia(id: number): void {
    this.loadingMedia.set(true);
    this.loadError.set(null);
    this.mediaService.get(id).subscribe({
      next: media => {
        this.fill(media);
        this.loadingMedia.set(false);
      },
      error: err => {
        this.loadingMedia.set(false);
        this.loadError.set(err.status === 404 ? 'Média introuvable.' : 'Impossible de charger le média.');
      }
    });
  }

  private fill(m: Media): void {
    const concertId = m.concert?.id ?? null;
    const rehearsalId = m.rehearsal?.id ?? null;
    this.target.set(rehearsalId && !concertId ? 'repetition' : 'concert');
    this.form.reset({
      // Les contrôles portent l'identifiant (optionValue="id")
      concert_id: concertId as never,
      rehearsal_id: rehearsalId as never,
      type: m.type,
      description: m.description ?? ''
    });
    this.form.controls.type.disable();
    this.currentFile.set(m.originalFilename || m.filename || null);
  }

  protected resetForm(): void {
    const id = this.editId();
    if (id !== null) {
      this.loadMedia(id);
    } else {
      this.form.reset();
      this.clearFiles();
    }
  }

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe({
      next: user => (this.currentUser = user),
      error: () => this.notification.error("Impossible de récupérer l'utilisateur connecté.")
    });
    this.concertStore.getAllConcerts();
    this.rehearsalStore.getAllRehearsals();
  }

  protected setTarget(value: LinkTarget | null): void {
    this.target.set(value ?? 'concert');
    this.form.patchValue({ concert_id: null, rehearsal_id: null });
  }

  protected onSelect(event: FileSelectEvent): void {
    const files = event.currentFiles ?? [];
    const accepted = files.filter(file => typeOfFile(file) !== null);
    if (accepted.length < files.length) {
      this.notification.error('Format de fichier non autorisé.');
    }
    this.setFiles(accepted);
  }

  protected removeFile(file: File): void {
    this.setFiles(this.selectedFiles().filter(f => f !== file));
  }

  protected clearFiles(): void {
    this.selectedFiles.set([]);
    this.uploader()?.clear();
  }

  /** Garde la liste du composant PrimeNG identique à la nôtre. */
  private setFiles(files: File[]): void {
    this.selectedFiles.set(files);
    const uploader = this.uploader();
    if (uploader) {
      uploader.files = [...files];
    }
  }

  protected formatSize(bytes: number): string {
    return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.ceil(bytes / 1024)} Ko`;
  }

  protected onSubmit(): void {
    const { concert_id, rehearsal_id } = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.error('Veuillez corriger les erreurs du formulaire.');
      return;
    }
    if (!concert_id && !rehearsal_id) {
      this.notification.error('Le média doit être lié à un concert ou une répétition.');
      return;
    }
    const editId = this.editId();
    if (editId !== null) {
      this.update(editId);
      return;
    }
    const files = this.selectedFiles();
    if (files.length === 0) {
      this.notification.error('Veuillez sélectionner au moins un fichier.');
      return;
    }
    if (!this.currentUser) {
      this.notification.error('Utilisateur non identifié, reconnectez-vous.');
      return;
    }

    const value = this.form.getRawValue();
    const mediaData: Record<string, unknown> = {
      ...value,
      description: value.description.trim(),
      user: { id: this.currentUser.id }
    };
    if (concert_id) {
      mediaData['concert'] = { id: concert_id };
    }
    if (rehearsal_id) {
      mediaData['rehearsal'] = { id: rehearsal_id };
    }

    this.upload(files, mediaData);
  }

  /** Envoie les fichiers l'un après l'autre ; un échec n'arrête pas les suivants. */
  private upload(files: File[], mediaData: Record<string, unknown>): void {
    const failed: File[] = [];
    let lastError = '';
    this.isLoading.set(true);
    from(files).pipe(
      concatMap((file, index) => {
        this.progress.set({ current: index + 1, total: files.length });
        return this.mediaService.create({ ...mediaData, type: typeOfFile(file) } as never, file).pipe(
          map(() => true),
          catchError(err => {
            failed.push(file);
            lastError = err.error?.message || "Erreur lors de l'envoi du média.";
            return of(false);
          })
        );
      }),
      finalize(() => {
        this.isLoading.set(false);
        this.progress.set(null);
      })
    ).subscribe({
      complete: () => {
        const sent = files.length - failed.length;
        if (sent > 0) {
          this.mediaStore.load(true);
          this.notification.success(sent === 1 ? 'Média ajouté avec succès !' : `${sent} médias ajoutés avec succès !`);
        }
        if (failed.length > 0) {
          // Le formulaire reste rempli : « Envoyer » relance uniquement les échecs
          this.setFiles(failed);
          this.notification.error(files.length === 1 ? lastError : `${failed.length} sur ${files.length} non envoyés : ${lastError}`);
          return;
        }
        this.form.reset();
        this.clearFiles();
      }
    });
  }

  /** Modification : description et rattachement ; le type est renvoyé tel quel (exigé par l'API). */
  private update(id: number): void {
    const value = this.form.getRawValue();
    const concertId = value.concert_id as unknown as number | null;
    const rehearsalId = value.rehearsal_id as unknown as number | null;
    const payload: MediaUpdate = {
      type: value.type,
      description: value.description.trim(),
      concert: concertId ? { id: concertId } : null,
      rehearsal: rehearsalId ? { id: rehearsalId } : null
    };
    this.isLoading.set(true);
    this.mediaService.update(id, payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.mediaStore.load(true);
        this.notification.success('Média modifié.');
        this.router.navigateByUrl('/admin');
      },
      error: err => {
        this.isLoading.set(false);
        this.notification.error(err.error?.message || 'Erreur lors de la modification du média.');
      }
    });
  }
}
