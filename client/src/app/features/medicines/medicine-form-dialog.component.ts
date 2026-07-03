import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MedicineService } from '../../core/services/medicine.service';
import { CategoryService } from '../../core/services/category.service';
import {
  FOOD_TIMING_OPTIONS,
  FREQUENCY_OPTIONS,
  Medicine,
  MedicineCategory,
  MedicinePayload,
} from '../../core/models/medicine.model';

/** Data passed in: an existing medicine when editing, or null when creating. */
export interface MedicineFormData {
  medicine: Medicine | null;
}

/** Slice an ISO datetime down to the `yyyy-MM-dd` a date <input> expects. */
const toDateInput = (iso: string | null | undefined): string =>
  iso ? iso.slice(0, 10) : '';

@Component({
  selector: 'app-medicine-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './medicine-form-dialog.component.html',
  styles: [
    `
      .medicine-form {
        display: flex;
        flex-direction: column;
        padding-top: 0.5rem;
      }
      .form-row {
        display: flex;
        gap: 0.75rem;
      }
      .form-row > * {
        flex: 1;
      }
      .w-full {
        width: 100%;
      }
      @media (max-width: 480px) {
        .form-row {
          flex-direction: column;
          gap: 0;
        }
      }
    `,
  ],
})
export class MedicineFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly medicineService = inject(MedicineService);
  private readonly categoryService = inject(CategoryService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<MedicineFormDialogComponent>);
  protected readonly data = inject<MedicineFormData>(MAT_DIALOG_DATA);

  readonly frequencyOptions = FREQUENCY_OPTIONS;
  readonly foodTimingOptions = FOOD_TIMING_OPTIONS;
  readonly categories = signal<MedicineCategory[]>([]);
  readonly saving = signal(false);
  readonly isEdit = !!this.data.medicine;

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    dosage: ['', [Validators.required, Validators.maxLength(60)]],
    quantity: this.fb.control<number | null>(null),
    frequency: this.fb.nonNullable.control<MedicinePayload['frequency']>('DAILY'),
    foodTiming: this.fb.nonNullable.control<MedicinePayload['foodTiming']>('ANYTIME'),
    startDate: ['', Validators.required],
    endDate: [''],
    categoryId: [''],
    notes: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    this.categoryService.list().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });

    const med = this.data.medicine;
    if (med) {
      this.form.patchValue({
        name: med.name,
        dosage: med.dosage,
        quantity: med.quantity,
        frequency: med.frequency,
        foodTiming: med.foodTiming,
        startDate: toDateInput(med.startDate),
        endDate: toDateInput(med.endDate),
        categoryId: med.categoryId ?? '',
        notes: med.notes ?? '',
      });
    } else {
      this.form.patchValue({ startDate: toDateInput(new Date().toISOString()) });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: MedicinePayload = {
      name: raw.name.trim(),
      dosage: raw.dosage.trim(),
      quantity: raw.quantity ?? null,
      frequency: raw.frequency,
      foodTiming: raw.foodTiming,
      startDate: raw.startDate,
      endDate: raw.endDate || null,
      notes: raw.notes?.trim() || undefined,
      categoryId: raw.categoryId || undefined,
    };

    this.saving.set(true);
    const request$ = this.isEdit
      ? this.medicineService.update(this.data.medicine!.id, payload)
      : this.medicineService.create(payload);

    request$.subscribe({
      next: (medicine) => {
        this.snackBar.open(
          this.isEdit ? 'Medicine updated' : 'Medicine added',
          'Close',
          { duration: 3000 }
        );
        this.dialogRef.close(medicine);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Save failed', 'Close', { duration: 4000 });
        this.saving.set(false);
      },
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }
}
