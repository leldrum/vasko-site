import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { FloatLabelModule } from 'primeng/floatlabel';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../services/auth-service';
import { UserService } from '../../services/user-service';
import { NotificationService } from '../toasts/notification-service';

function sameAsNew(group: AbstractControl): ValidationErrors | null {
  const pwd = group.get('newPassword')?.value;
  const confirm = group.get('confirm')?.value;
  return pwd && confirm && pwd !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, CardModule, ButtonModule, FloatLabelModule, PasswordModule, MessageModule],
  templateUrl: './change-password.html',
  styleUrl: './change-password.css'
})
export class ChangePassword {
  protected auth = inject(AuthService);
  private userService = inject(UserService);
  private notification = inject(NotificationService);
  private router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      currentPassword: ['', [Validators.required, Validators.maxLength(72)]],
      newPassword: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(72)]],
      confirm: ['', Validators.required]
    },
    { validators: sameAsNew }
  );

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected invalid(name: 'currentPassword' | 'newPassword' | 'confirm'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.userService.changeOwnPassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.auth.markPasswordChanged();
        this.form.reset();
        this.notification.success('Mot de passe modifié.');
        this.router.navigateByUrl(this.auth.isAdmin() ? '/admin' : '/');
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.status === 429 ? 'Trop de tentatives, réessayez dans quelques minutes.' : err.error?.message || 'Modification impossible.'
        );
      }
    });
  }
}
