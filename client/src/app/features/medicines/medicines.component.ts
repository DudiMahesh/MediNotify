import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { MedicineService } from '../../core/services/medicine.service';
import { CategoryService } from '../../core/services/category.service';
import {
  FOOD_TIMING_OPTIONS,
  FREQUENCY_OPTIONS,
  Medicine,
  MedicineCategory,
  MedicineFrequency,
} from '../../core/models/medicine.model';
import { PaginationMeta } from '../../core/models/api-response.model';
import {
  MedicineFormDialogComponent,
  MedicineFormData,
} from './medicine-form-dialog.component';

/** "My Medicines" — paginated, searchable, filterable list with CRUD. */
@Component({
  selector: 'app-medicines',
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
    MatSelectModule,
    MatChipsModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatMenuModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  templateUrl: './medicines.component.html',
  styleUrl: './medicines.component.css',
})
export class MedicinesComponent {
  private readonly medicineService = inject(MedicineService);
  private readonly categoryService = inject(CategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly frequencyOptions = FREQUENCY_OPTIONS;
  readonly foodTimingLabels = new Map(FOOD_TIMING_OPTIONS.map((o) => [o.value, o.label]));

  readonly medicines = signal<Medicine[]>([]);
  readonly categories = signal<MedicineCategory[]>([]);
  readonly loading = signal(false);
  readonly meta = signal<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Filter state (bound to the toolbar controls).
  search = '';
  categoryId = '';
  frequency: MedicineFrequency | '' = '';

  private page = 1;
  private readonly limit = 10;
  private readonly search$ = new Subject<string>();

  ngOnInit(): void {
    this.categoryService.list().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });

    // Debounce free-text search so we don't hit the API on every keystroke.
    this.search$.pipe(debounceTime(350), distinctUntilChanged()).subscribe(() => {
      this.page = 1;
      this.load();
    });

    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.medicineService
      .list({
        page: this.page,
        limit: this.limit,
        search: this.search || undefined,
        categoryId: this.categoryId || undefined,
        frequency: this.frequency || undefined,
      })
      .subscribe({
        next: (res) => {
          this.medicines.set(res.medicines);
          this.meta.set(res.meta);
          this.loading.set(false);
        },
        error: (err) => {
          this.snackBar.open(err.error?.message || 'Failed to load medicines', 'Close', {
            duration: 4000,
          });
          this.loading.set(false);
        },
      });
  }

  onSearchChange(value: string): void {
    this.search = value;
    this.search$.next(value);
  }

  onFilterChange(): void {
    this.page = 1;
    this.load();
  }

  onPage(event: PageEvent): void {
    this.page = event.pageIndex + 1;
    this.load();
  }

  openForm(medicine: Medicine | null = null): void {
    const ref = this.dialog.open(MedicineFormDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: { medicine } satisfies MedicineFormData,
    });
    ref.afterClosed().subscribe((result?: Medicine) => {
      if (result) this.load();
    });
  }

  deleteMedicine(medicine: Medicine): void {
    if (!confirm(`Delete "${medicine.name}"? This cannot be undone.`)) return;

    this.medicineService.remove(medicine.id).subscribe({
      next: () => {
        this.snackBar.open('Medicine deleted', 'Close', { duration: 3000 });
        // If we just emptied the last item on a page, step back a page.
        if (this.medicines().length === 1 && this.page > 1) this.page--;
        this.load();
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Delete failed', 'Close', { duration: 4000 });
      },
    });
  }

  foodTimingLabel(value: string): string {
    return this.foodTimingLabels.get(value as never) ?? value;
  }
}
