import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ReminderService } from '../../core/services/reminder.service';
import { Reminder, WEEKDAYS } from '../../core/models/reminder.model';
import {
  ReminderFormDialogComponent,
  ReminderFormData,
} from './reminder-form-dialog.component';

/** "My Reminders" — list, toggle, edit and delete the user's reminders. */
@Component({
  selector: 'app-reminders',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatSlideToggleModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule,
  ],
  templateUrl: './reminders.component.html',
  styleUrl: './reminders.component.css',
})
export class RemindersComponent {
  private readonly reminderService = inject(ReminderService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly reminders = signal<Reminder[]>([]);
  readonly loading = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.reminderService.listReminders().subscribe({
      next: (reminders) => {
        this.reminders.set(reminders);
        this.loading.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Failed to load reminders', 'Close', {
          duration: 4000,
        });
        this.loading.set(false);
      },
    });
  }

  openForm(reminder: Reminder | null = null): void {
    const ref = this.dialog.open(ReminderFormDialogComponent, {
      width: '460px',
      maxWidth: '95vw',
      data: { reminder } satisfies ReminderFormData,
    });
    ref.afterClosed().subscribe((result?: Reminder) => {
      if (result) this.load();
    });
  }

  toggleActive(reminder: Reminder, isActive: boolean): void {
    this.reminderService.updateReminder(reminder.id, { isActive }).subscribe({
      next: (updated) => {
        this.reminders.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Update failed', 'Close', { duration: 4000 });
        this.load(); // resync the toggle on failure
      },
    });
  }

  deleteReminder(reminder: Reminder): void {
    const label = reminder.medicine?.name ?? 'this medicine';
    if (!confirm(`Delete the ${reminder.timeOfDay} reminder for ${label}?`)) return;

    this.reminderService.deleteReminder(reminder.id).subscribe({
      next: () => {
        this.snackBar.open('Reminder deleted', 'Close', { duration: 3000 });
        this.reminders.update((list) => list.filter((r) => r.id !== reminder.id));
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Delete failed', 'Close', { duration: 4000 });
      },
    });
  }

  /** Human-readable recurrence summary, e.g. "Weekly · Mon, Wed". */
  recurrenceLabel(r: Reminder): string {
    switch (r.frequency) {
      case 'WEEKLY': {
        const days = r.daysOfWeek
          .map((d) => WEEKDAYS.find((w) => w.value === d)?.label)
          .filter(Boolean)
          .join(', ');
        return days ? `Weekly · ${days}` : 'Weekly';
      }
      case 'MONTHLY':
        return r.dayOfMonth ? `Monthly · day ${r.dayOfMonth}` : 'Monthly';
      case 'CUSTOM':
        return 'Custom';
      default:
        return 'Daily';
    }
  }
}
