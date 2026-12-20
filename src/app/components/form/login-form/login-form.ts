import { Component, inject, input, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { AuthService } from '../../../services/auth-service';
import { LoginFormService } from '../services/login-form-service';
import { NotificationService } from '../../toasts/notification-service';
import { safeInternalPath } from '../../../utils/url';

@Component({
  selector: 'app-login-form',
  imports: [
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    FloatLabelModule,
    InputTextModule,
    PasswordModule,
    MessageModule,
    IconFieldModule,
    InputIconModule
  ],
  templateUrl: './login-form.html',
  styleUrl: './login-form.css'
})
export class LoginForm {
  private authService = inject(AuthService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  /** Page demandée avant la redirection vers la connexion (query param). */
  readonly redirect = input<string>();

  protected readonly form = inject(LoginFormService).createForm({});
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected invalid(name: 'mail' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.isLoading.set(false);
        if (!this.authService.isAuthenticated()) {
          this.errorMessage.set('Réponse du serveur invalide.');
          return;
        }
        if (this.authService.mustChangePassword()) {
          this.notification.info('Choisissez maintenant votre mot de passe personnel.', 'Bienvenue');
          this.router.navigateByUrl('/compte/mot-de-passe');
          return;
        }
        this.notification.success('Vous êtes connecté !');
        this.router.navigateByUrl(safeInternalPath(this.redirect(), this.authService.isAdmin() ? '/admin' : '/'));
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.form.controls.password.reset();
        // Message volontairement générique : ne révèle pas si l'email existe
        this.errorMessage.set(
          err.status === 0
            ? 'Serveur injoignable, réessayez plus tard.'
            : err.status === 429
              ? 'Trop de tentatives, patientez quelques minutes.'
              : 'Email ou mot de passe incorrect.'
        );
      }
    });
  }
}
