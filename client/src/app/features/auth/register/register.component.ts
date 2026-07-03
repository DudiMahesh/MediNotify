import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { matchValidator } from '../../../shared/validators/match.validator';

@Component({
  selector: 'app-register',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly hidePassword = signal(true);

  protected readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9+\-\s()]{7,20}$/)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          // mirror the server's rules for instant feedback
          Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/),
        ],
      ],
      confirmPassword: ['', [Validators.required]],
      role: ['USER' as 'USER' | 'ADMIN', [Validators.required]],
      adminSecretKey: [''],
    },
    { validators: matchValidator('password', 'confirmPassword') }
  );

  /** Whether the ADMIN role is selected (controls admin-key field visibility). */
  protected readonly isAdmin = signal(false);

  constructor() {
    this.form.controls.role.valueChanges.subscribe((role) => {
      const adminSelected = role === 'ADMIN';
      this.isAdmin.set(adminSelected);
      const keyCtrl = this.form.controls.adminSecretKey;
      keyCtrl.setValidators(adminSelected ? [Validators.required] : []);
      keyCtrl.updateValueAndValidity();
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const raw = this.form.getRawValue();
    const payload = {
      ...raw,
      phone: raw.phone || undefined,
      adminSecretKey: raw.role === 'ADMIN' ? raw.adminSecretKey : undefined,
    };
    this.auth.register(payload).subscribe({
      next: (user) => {
        this.loading.set(false);
        this.toast.success(`Welcome, ${user.fullName}! Your account is ready.`);
        this.router.navigate([user.role === 'ADMIN' ? '/admin' : '/dashboard']);
      },
      error: () => this.loading.set(false),
    });
  }
}
