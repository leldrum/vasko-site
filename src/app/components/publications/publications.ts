import { Component, ElementRef, OnInit, afterNextRender, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TextareaModule } from 'primeng/textarea';
import { ConcertStore } from '../../stores/concert-store';
import { MediaStore } from '../../stores/media-store';
import { DEFAULT_IMAGE, SOCIAL_LINKS, absoluteUrl } from '../../services/seo-service';
import { NotificationService } from '../toasts/notification-service';
import { POST_FORMATS, PostFormat, drawPost, loadPostFonts } from '../../utils/social-image';
import { Network, POST_KIND_LABELS, PostContent, PostKind, buildCaption, defaultContent, kindsFor } from '../../utils/social-post';

const FREE = 'libre';

interface PhotoChoice {
  url: string;
  thumbUrl: string;
  label: string;
  /** Photo choisie sur l'appareil : lue directement, la CSP du site interdit fetch() sur blob: et data:. */
  file?: File;
}

const GROUP_PHOTO: PhotoChoice = { url: DEFAULT_IMAGE, thumbUrl: DEFAULT_IMAGE, label: 'Photo du groupe' };

async function loadBitmap({ url, file }: Pick<PhotoChoice, 'url' | 'file'>): Promise<ImageBitmap> {
  if (file) {
    return createImageBitmap(file);
  }
  // no-store : une copie mise en cache par une balise <img> n'a pas l'en-tête CORS et serait refusée
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return createImageBitmap(await response.blob());
}

/** Page /admin/publications : visuel et texte prêts à publier sur Instagram et Facebook. */
@Component({
  selector: 'app-publications',
  imports: [FormsModule, RouterLink, ButtonModule, InputTextModule, MessageModule, SelectModule, SelectButtonModule, TextareaModule],
  templateUrl: './publications.html',
  styleUrl: './publications.css'
})
export class Publications implements OnInit {
  protected readonly store = inject(ConcertStore);
  private readonly mediaStore = inject(MediaStore);
  private readonly notification = inject(NotificationService);

  /** Concert ouvert depuis l'administration (?concert=<id>). */
  readonly concertId = input<string | undefined>(undefined, { alias: 'concert' });

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  // --- Choix de l'utilisateur (null = valeur proposée) ---
  private readonly chosenSubject = signal<string | null>(null);
  private readonly chosenKind = signal<PostKind | null>(null);
  private readonly chosenPhoto = signal<PhotoChoice | null>(null);
  private readonly contentEdits = signal<Partial<PostContent>>({});
  private readonly captionEdits = signal<Partial<Record<Network, string>>>({});
  protected readonly format = signal<PostFormat>('publication');
  protected readonly network = signal<Network>('instagram');
  protected readonly focus = signal(50);

  protected readonly subjectOptions = computed(() => [
    { label: 'Publication libre', value: FREE },
    ...this.store.all().map(c => ({ label: `${c.date.toLocaleDateString('fr-FR')} : ${c.title}`, value: c.key }))
  ]);

  protected readonly subject = computed(() => {
    const chosen = this.chosenSubject();
    if (chosen) {
      return chosen;
    }
    const id = Number(this.concertId());
    const all = this.store.all();
    return ((id && all.find(c => c.id === id)) || this.store.next() || all[0])?.key ?? FREE;
  });

  protected readonly concert = computed(() => this.store.all().find(c => c.key === this.subject()) ?? null);

  protected readonly kindOptions = computed(() => kindsFor(this.concert()).map(value => ({ value, label: POST_KIND_LABELS[value] })));
  protected readonly kind = computed<PostKind>(() => this.chosenKind() ?? this.kindOptions()[0].value);

  protected readonly content = computed<PostContent>(() => ({ ...defaultContent(this.kind(), this.concert()), ...this.contentEdits() }));

  protected readonly caption = computed(() => {
    const concert = this.concert();
    const url = absoluteUrl(concert ? `/concert/${concert.slug}` : '/');
    const network = this.network();
    return this.captionEdits()[network] ?? buildCaption(network, this.kind(), this.content(), concert, url);
  });

  // --- Photo ---
  private readonly uploaded = signal<PhotoChoice | null>(null);
  protected readonly photos = computed<PhotoChoice[]>(() => {
    const uploaded = this.uploaded();
    return [
      ...(uploaded ? [uploaded] : []),
      GROUP_PHOTO,
      ...this.mediaStore.images().map(m => ({ url: m.url, thumbUrl: m.thumbUrl, label: m.description || 'Photo du site' }))
    ];
  });
  /** Après un concert, sa propre photo est proposée en premier. */
  private readonly photo = computed<PhotoChoice>(() => {
    const own = this.kind() === 'merci' ? this.concert()?.photos[0] : undefined;
    return this.chosenPhoto() ?? (own ? { url: own.url, thumbUrl: own.thumbUrl, label: own.description } : GROUP_PHOTO);
  });
  protected readonly photoUrl = computed(() => this.photo().url);
  private readonly bitmap = signal<ImageBitmap | null>(null);
  protected readonly photoError = signal(false);
  private readonly photoLoading = signal(true);
  protected readonly smallPhoto = computed(() => {
    const b = this.bitmap();
    return b && b.width < POST_FORMATS.publication.width ? b.width : null;
  });

  // --- Image finale ---
  private readonly logo = signal<ImageBitmap | null>(null);
  private readonly ready = signal(false);
  protected readonly file = signal<File | null>(null);
  protected readonly canShare = computed(() => {
    const file = this.file();
    return !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  });

  protected readonly formatOptions = [
    { label: 'Publication', value: 'publication' },
    { label: 'Story', value: 'story' }
  ];
  protected readonly networkOptions = [
    { label: 'Instagram', value: 'instagram' },
    { label: 'Facebook', value: 'facebook' }
  ];
  protected readonly networkUrl = computed(() => SOCIAL_LINKS.find(l => l.includes(`${this.network()}.com`)) ?? null);

  constructor() {
    afterNextRender(async () => {
      const [logo] = await Promise.all([loadBitmap({ url: '/images/logo.webp' }).catch(() => null), loadPostFonts()]);
      this.logo.set(logo);
      this.ready.set(true);
    });

    effect(onCleanup => {
      const photo = this.photo();
      let stale = false;
      onCleanup(() => (stale = true));
      this.photoLoading.set(true);
      loadBitmap(photo).then(
        bitmap => {
          if (!stale) {
            this.bitmap.set(bitmap);
            this.photoError.set(false);
            this.photoLoading.set(false);
          }
        },
        () => {
          if (!stale) {
            this.bitmap.set(null);
            this.photoError.set(true);
            this.photoLoading.set(false);
          }
        }
      );
    });

    effect(onCleanup => {
      if (!this.ready()) {
        return;
      }
      const canvas = this.canvas().nativeElement;
      const name = `vasko-${this.concert()?.slug ?? FREE}-${this.format()}.jpg`;
      drawPost(canvas, this.format(), this.content(), this.bitmap(), this.logo(), this.focus() / 100);
      // Fichier préparé d'avance : le partage doit partir directement du clic
      let stale = false;
      onCleanup(() => (stale = true));
      this.file.set(null);
      // Pas d'export avec l'ancienne photo pendant que la nouvelle se charge
      if (this.photoLoading()) {
        return;
      }
      canvas.toBlob(blob => {
        if (!stale && blob) {
          this.file.set(new File([blob], name, { type: 'image/jpeg' }));
        }
      }, 'image/jpeg', 0.92);
    });
  }

  ngOnInit(): void {
    this.store.load();
    this.mediaStore.load();
  }

  protected setSubject(value: string): void {
    this.chosenSubject.set(value);
    this.chosenPhoto.set(null);
    this.setKind(null);
  }

  protected setKind(value: PostKind | null): void {
    this.chosenKind.set(value);
    this.contentEdits.set({});
    this.captionEdits.set({});
  }

  protected edit(field: keyof PostContent, value: string): void {
    this.contentEdits.update(e => ({ ...e, [field]: value }));
  }

  protected editCaption(value: string): void {
    this.captionEdits.update(e => ({ ...e, [this.network()]: value }));
  }

  protected setPhoto(photo: PhotoChoice): void {
    this.chosenPhoto.set(photo);
    this.focus.set(50);
  }

  protected async onUpload(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) {
      return;
    }
    // Relue tout de suite : un format illisible (HEIC hors Safari, PDF...) est signalé sans changer le visuel
    try {
      (await createImageBitmap(file)).close();
    } catch {
      this.notification.error("Cette photo n'est pas lisible ici. Essayez un fichier JPEG ou PNG.");
      return;
    }
    const previous = this.uploaded();
    const url = URL.createObjectURL(file);
    const photo = { url, thumbUrl: url, label: file.name, file };
    this.uploaded.set(photo);
    this.setPhoto(photo);
    if (previous) {
      URL.revokeObjectURL(previous.url);
    }
  }

  protected download(): void {
    const file = this.file();
    if (!file) {
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  protected async copyCaption(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.caption());
      this.notification.success('Texte copié.');
    } catch {
      this.notification.error('Impossible de copier le texte.');
    }
  }

  /** Feuille de partage du téléphone. Instagram ignore le texte joint : il est copié pour être collé. */
  protected async share(): Promise<void> {
    const file = this.file();
    if (!file) {
      return;
    }
    const copied = this.copyCaption();
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        this.notification.error("Le partage n'a pas fonctionné. Téléchargez l'image à la place.");
      }
    }
    await copied;
  }
}
