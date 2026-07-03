import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { ToastService } from '../../shared/services/toast.service';
import { PrescriptionService } from '../../core/services/prescription.service';
import { Prescription } from '../../core/models/prescription.model';
import { PaginationMeta } from '../../core/models/api-response.model';

const MAX_BYTES = 5 * 1024 * 1024; // mirror the server's 5 MB limit

/** "My Prescriptions" — upload scans, view, and delete them. */
@Component({
  selector: 'app-prescriptions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatPaginatorModule,
  ],
  templateUrl: './prescriptions.component.html',
  styleUrl: './prescriptions.component.css',
})
export class PrescriptionsComponent {
  private readonly service = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  readonly prescriptions = signal<Prescription[]>([]);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly meta = signal<PaginationMeta>({ page: 1, limit: 12, total: 0, totalPages: 1 });

  // Upload form state.
  file: File | null = null;
  previewUrl: string | null = null;
  title = '';
  notes = '';

  private page = 1;
  private readonly limit = 12;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.list({ page: this.page, limit: this.limit }).subscribe({
      next: (res) => {
        this.prescriptions.set(res.prescriptions);
        this.meta.set(res.meta);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Failed to load prescriptions');
        this.loading.set(false);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.toast.error('Please choose an image file');
      return;
    }
    if (file.size > MAX_BYTES) {
      this.toast.error('Image must be 5 MB or smaller');
      return;
    }
    this.file = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  clearSelection(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.file = null;
    this.previewUrl = null;
    this.title = '';
    this.notes = '';
  }

  upload(): void {
    if (!this.file) {
      this.toast.error('Choose an image first');
      return;
    }
    this.uploading.set(true);
    this.service
      .create(this.file, { title: this.title || undefined, notes: this.notes || undefined })
      .subscribe({
        next: () => {
          this.toast.success('Prescription uploaded');
          this.clearSelection();
          this.uploading.set(false);
          this.page = 1;
          this.load();
        },
        error: (err) => {
          this.toast.error(err.error?.message || 'Upload failed');
          this.uploading.set(false);
        },
      });
  }

  remove(p: Prescription): void {
    if (!confirm('Delete this prescription? This cannot be undone.')) return;
    this.busyId.set(p.id);
    this.service.remove(p.id).subscribe({
      next: () => {
        this.toast.success('Prescription deleted');
        this.busyId.set(null);
        if (this.prescriptions().length === 1 && this.page > 1) this.page--;
        this.load();
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Delete failed');
        this.busyId.set(null);
      },
    });
  }

  onPage(event: PageEvent): void {
    this.page = event.pageIndex + 1;
    this.load();
  }

  openImage(url: string): void {
    window.open(url, '_blank', 'noopener');
  }
}
