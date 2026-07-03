import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ReminderService } from '../../core/services/reminder.service';
import { MedicineService } from '../../core/services/medicine.service';
import { FREQUENCY_OPTIONS, Medicine, MedicineFrequency } from '../../core/models/medicine.model';
import { Reminder, ReminderPayload, WEEKDAYS } from '../../core/models/reminder.model';

export interface ReminderFormData {
  reminder: Reminder | null;
  /** Optional pre-selected medicine (when adding from a medicine context). */
  medicineId?: string;
}

@Component({
  selector: 'app-reminder-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatSlideToggleModule,
  ],
  templateUrl: './reminder-form-dialog.component.html',
  styles: [
    `
      .reminder-form {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        padding-top: 0.5rem;
        min-width: 320px;
      }
      .w-full {
        width: 100%;
      }
      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.5rem 0;
      }
      mat-button-toggle-group {
        flex-wrap: wrap;
      }
    `,
  ],
})
export class ReminderFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly reminderService = inject(ReminderService);
  private readonly medicineService = inject(MedicineService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<ReminderFormDialogComponent>);
  protected readonly data = inject<ReminderFormData>(MAT_DIALOG_DATA);

  readonly frequencyOptions = FREQUENCY_OPTIONS;
  readonly weekdays = WEEKDAYS;
  readonly medicines = signal<Medicine[]>([]);
  readonly saving = signal(false);
  readonly isEdit = !!this.data.reminder;

  form = this.fb.nonNullable.group({
    medicineId: ['', Validators.required],
    timeOfDay: ['09:00', [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
    frequency: this.fb.nonNullable.control<MedicineFrequency>('DAILY'),
    daysOfWeek: this.fb.nonNullable.control<number[]>([]),
    dayOfMonth: this.fb.control<number | null>(null),
    isActive: [true],
  });

  // Reactive flags drive which recurrence inputs are shown/required.
  readonly frequency = signal<MedicineFrequency>('DAILY');
  readonly showWeekdays = computed(() => this.frequency() === 'WEEKLY');
  readonly showDayOfMonth = computed(() => this.frequency() === 'MONTHLY');

  ngOnInit(): void {
    // Medicines only needed when creating (medicine is fixed on edit).
    if (!this.isEdit) {
      this.medicineService.list({ limit: 100 }).subscribe({
        next: (res) => this.medicines.set(res.medicines),
        error: () => this.medicines.set([]),
      });
    }

    this.form.controls.frequency.valueChanges.subscribe((f) => this.frequency.set(f));

    const r = this.data.reminder;
    if (r) {
      this.form.patchValue({
        medicineId: r.medicineId,
        timeOfDay: r.timeOfDay,
        frequency: r.frequency,
        daysOfWeek: r.daysOfWeek ?? [],
        dayOfMonth: r.dayOfMonth,
        isActive: r.isActive,
      });
      this.form.controls.medicineId.disable(); // can't move a reminder to another medicine
      this.frequency.set(r.frequency);
    } else if (this.data.medicineId) {
      this.form.patchValue({ medicineId: this.data.medicineId });
    }
  }

  toggleDay(value: number): void {
    const ctrl = this.form.controls.daysOfWeek;
    const set = new Set(ctrl.value);
    set.has(value) ? set.delete(value) : set.add(value);
    ctrl.setValue([...set].sort((a, b) => a - b));
  }

  isDaySelected(value: number): boolean {
    return this.form.controls.daysOfWeek.value.includes(value);
  }

  save(): void {
    const freq = this.form.controls.frequency.value;
    if (freq === 'WEEKLY' && this.form.controls.daysOfWeek.value.length === 0) {
      this.snackBar.open('Pick at least one weekday', 'Close', { duration: 3000 });
      return;
    }
    if (freq === 'MONTHLY' && !this.form.controls.dayOfMonth.value) {
      this.snackBar.open('Pick a day of the month', 'Close', { duration: 3000 });
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: ReminderPayload = {
      medicineId: raw.medicineId,
      timeOfDay: raw.timeOfDay,
      frequency: raw.frequency,
      daysOfWeek: freq === 'WEEKLY' ? raw.daysOfWeek : [],
      dayOfMonth: freq === 'MONTHLY' ? raw.dayOfMonth : null,
      isActive: raw.isActive,
    };

    this.saving.set(true);
    const request$ = this.isEdit
      ? this.reminderService.updateReminder(this.data.reminder!.id, {
          // medicineId is immutable on edit — omit it
          timeOfDay: payload.timeOfDay,
          frequency: payload.frequency,
          daysOfWeek: payload.daysOfWeek,
          dayOfMonth: payload.dayOfMonth,
          isActive: payload.isActive,
        })
      : this.reminderService.createReminder(payload);

    request$.subscribe({
      next: (reminder) => {
        this.snackBar.open(this.isEdit ? 'Reminder updated' : 'Reminder created', 'Close', {
          duration: 3000,
        });
        this.dialogRef.close(reminder);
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
