import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { FloatLabelModule } from 'primeng/floatlabel';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageModule } from 'primeng/message';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { ROLE_LABELS, UserRole, UserSummary } from '../../models/user-model';
import { UserService, generateTemporaryPassword } from '../../services/user-service';
import { AuthService } from '../../services/auth-service';
import { NotificationService } from '../toasts/notification-service';

interface Credentials {
  name: string;
  mail: string;
  password: string;
}

@Component({
  selector: 'app-accounts',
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
    SelectModule,
    TagModule,
    TooltipModule,
    MessageModule,
    InputGroupModule,
    InputGroupAddonModule
  ],
  templateUrl: './accounts.html',
  styleUrl: './accounts.css'
})
export class Accounts implements OnInit {
  private userService = inject(UserService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);
  private confirmation = inject(ConfirmationService);

  protected readonly users = signal<UserSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly myId = signal<number | null>(null);

  protected readonly roleOptions = (Object.keys(ROLE_LABELS) as UserRole[]).map(value => ({
    value,
    label: ROLE_LABELS[value]
  }));

  // --- Création ---
  protected readonly createVisible = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    mail: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    role: ['ADMIN' as UserRole, Validators.required],
    password: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(72)]]
  });

  /** Identifiants à transmettre, affichés une seule fois après création ou réinitialisation. */
  protected readonly credentials = signal<Credentials | null>(null);

  ngOnInit(): void {
    this.load();
    this.auth.getCurrentUser().subscribe({ next: u => this.myId.set(u.id), error: () => undefined });
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.userService.getAll().subscribe({
      next: users => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger les comptes.');
        this.loading.set(false);
      }
    });
  }

  protected roleLabel(role: UserRole): string {
    return ROLE_LABELS[role] ?? role;
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected openCreate(): void {
    this.form.reset({ firstName: '', name: '', mail: '', role: 'ADMIN', password: generateTemporaryPassword() });
    this.createVisible.set(true);
  }

  protected regenerate(): void {
    this.form.controls.password.setValue(generateTemporaryPassword());
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.userService
      .create({ ...v, firstName: v.firstName.trim(), name: v.name.trim(), mail: v.mail.trim() })
      .subscribe({
        next: user => {
          this.saving.set(false);
          this.createVisible.set(false);
          this.users.update(list => [...list, user].sort((a, b) => a.firstName.localeCompare(b.firstName)));
          this.credentials.set({ name: `${user.firstName} ${user.name}`, mail: user.mail, password: v.password });
          this.form.reset();
        },
        error: err => {
          this.saving.set(false);
          this.notification.error(err.error?.message || 'Création impossible.');
        }
      });
  }

  protected changeRole(user: UserSummary, role: UserRole): void {
    if (role === user.role) {
      return;
    }
    this.userService.updateRole(user.id, role).subscribe({
      next: updated => {
        this.users.update(list => list.map(u => (u.id === updated.id ? updated : u)));
        this.notification.success(`${updated.firstName} est maintenant ${this.roleLabel(updated.role).toLowerCase()}.`);
      },
      error: err => {
        this.notification.error(err.error?.message || 'Modification impossible.');
        this.load();
      }
    });
  }

  protected resetPassword(user: UserSummary): void {
    this.confirmation.confirm({
      header: 'Nouveau mot de passe provisoire',
      message: `Générer un nouveau mot de passe provisoire pour ${user.firstName} ${user.name} ? L'ancien ne fonctionnera plus.`,
      icon: 'pi pi-key',
      acceptLabel: 'Générer',
      rejectLabel: 'Annuler',
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => {
        const password = generateTemporaryPassword();
        this.userService.resetPassword(user.id, password).subscribe({
          next: updated => {
            this.users.update(list => list.map(u => (u.id === updated.id ? updated : u)));
            this.credentials.set({ name: `${updated.firstName} ${updated.name}`, mail: updated.mail, password });
          },
          error: err => this.notification.error(err.error?.message || 'Réinitialisation impossible.')
        });
      }
    });
  }

  protected remove(user: UserSummary): void {
    this.confirmation.confirm({
      header: 'Supprimer le compte',
      message: `Supprimer définitivement le compte de ${user.firstName} ${user.name} (${user.mail}) ?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonProps: { severity: 'danger', icon: 'pi pi-trash' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () =>
        this.userService.delete(user.id).subscribe({
          next: () => {
            this.users.update(list => list.filter(u => u.id !== user.id));
            this.notification.success('Compte supprimé.');
          },
          error: err => this.notification.error(err.error?.message || 'Suppression impossible.')
        })
    });
  }

  protected credentialsText(c: Credentials): string {
    return `Site VASKO : https://vasko-music.fr/login\nEmail : ${c.mail}\nMot de passe provisoire : ${c.password}\n(à changer à la première connexion)`;
  }

  protected async copyCredentials(c: Credentials): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.credentialsText(c));
      this.notification.success('Identifiants copiés.');
    } catch {
      this.notification.error('Copie impossible, sélectionnez le texte manuellement.');
    }
  }
}
