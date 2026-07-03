import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatDialogModule,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly user = this.authService.user;
  readonly loading = signal(false);
  readonly uploadingAvatar = signal(false);

  profileForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', [Validators.pattern(/^[0-9+\-\s()]{7,20}$/)]],
  });

  passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)]],
    confirmPassword: ['', Validators.required],
  });

  ngOnInit(): void {
    const currentUser = this.user();
    if (currentUser) {
      this.profileForm.patchValue({
        fullName: currentUser.fullName,
        phone: currentUser.phone || '',
      });
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      this.snackBar.open('Only JPEG, PNG, WEBP or GIF images allowed', 'Close', { duration: 3000 });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.snackBar.open('Image must be 5 MB or smaller', 'Close', { duration: 3000 });
      return;
    }

    this.uploadingAvatar.set(true);
    this.userService.uploadAvatar(file).subscribe({
      next: () => {
        this.snackBar.open('Profile image updated', 'Close', { duration: 3000 });
        this.uploadingAvatar.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Upload failed', 'Close', { duration: 4000 });
        this.uploadingAvatar.set(false);
      },
    });
  }

  removeAvatar(): void {
    if (!confirm('Remove your profile image?')) return;
    this.uploadingAvatar.set(true);
    this.userService.removeAvatar().subscribe({
      next: () => {
        this.snackBar.open('Profile image removed', 'Close', { duration: 3000 });
        this.uploadingAvatar.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Failed to remove image', 'Close', { duration: 4000 });
        this.uploadingAvatar.set(false);
      },
    });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) return;
    this.loading.set(true);
    this.userService.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: () => {
        this.snackBar.open('Profile updated', 'Close', { duration: 3000 });
        this.loading.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Update failed', 'Close', { duration: 4000 });
        this.loading.set(false);
      },
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) return;
    const { newPassword, confirmPassword } = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.snackBar.open('Passwords do not match', 'Close', { duration: 3000 });
      return;
    }

    this.loading.set(true);
    this.userService.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.snackBar.open('Password changed successfully', 'Close', { duration: 3000 });
        this.passwordForm.reset();
        this.loading.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Password change failed', 'Close', { duration: 4000 });
        this.loading.set(false);
      },
    });
  }

  deleteAccount(): void {
    const confirmed = confirm(
      'Are you sure you want to delete your account? This action cannot be undone.'
    );
    if (!confirmed) return;

    this.loading.set(true);
    this.userService.deleteAccount().subscribe({
      next: () => {
        this.snackBar.open('Account deleted', 'Close', { duration: 3000 });
        this.authService.logout().subscribe(() => this.router.navigate(['/auth/login']));
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Delete failed', 'Close', { duration: 4000 });
        this.loading.set(false);
      },
    });
  }
}
