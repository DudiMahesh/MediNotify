import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ThemePalette } from '@angular/material/core';
import { ReminderService } from '../../core/services/reminder.service';
import { Dose, DoseStatus, SNOOZE_OPTIONS } from '../../core/models/reminder.model';

/** "Today's Doses" — the user acts on scheduled doses (taken / skipped / snooze). */
@Component({
  selector: 'app-doses',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatSnackBarModule,
  ],
  templateUrl: './doses.component.html',
  styleUrl: './doses.component.css',
})
export class DosesComponent {
  private readonly reminderService = inject(ReminderService);
  private readonly snackBar = inject(MatSnackBar);

  readonly snoozeOptions = SNOOZE_OPTIONS;
  readonly doses = signal<Dose[]>([]);
  readonly loading = signal(false);
  readonly busyId = signal<string | null>(null);

  // Pending doses float to the top; everything else keeps schedule order.
  readonly ordered = computed(() =>
    [...this.doses()].sort((a, b) => {
      const pa = a.status === 'PENDING' ? 0 : 1;
      const pb = b.status === 'PENDING' ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return a.scheduledFor.localeCompare(b.scheduledFor);
    })
  );

  readonly pendingCount = computed(
    () => this.doses().filter((d) => d.status === 'PENDING').length
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    // Local YYYY-MM-DD for "today".
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    this.reminderService.listDoses({ date: today }).subscribe({
      next: (doses) => {
        this.doses.set(doses);
        this.loading.set(false);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Failed to load doses', 'Close', {
          duration: 4000,
        });
        this.loading.set(false);
      },
    });
  }

  mark(dose: Dose, status: 'TAKEN' | 'SKIPPED'): void {
    this.busyId.set(dose.id);
    this.reminderService.markDose(dose.id, status).subscribe({
      next: (updated) => this.replace(updated),
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Action failed', 'Close', { duration: 4000 });
        this.busyId.set(null);
      },
    });
  }

  snooze(dose: Dose, minutes: number): void {
    this.busyId.set(dose.id);
    this.reminderService.snoozeDose(dose.id, minutes).subscribe({
      next: (updated) => {
        this.replace(updated);
        this.snackBar.open(`Snoozed for ${minutes} min`, 'Close', { duration: 2500 });
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Snooze failed', 'Close', { duration: 4000 });
        this.busyId.set(null);
      },
    });
  }

  private replace(updated: Dose): void {
    this.doses.update((list) => list.map((d) => (d.id === updated.id ? updated : d)));
    this.busyId.set(null);
  }

  statusColor(status: DoseStatus): ThemePalette {
    const map: Record<DoseStatus, ThemePalette> = {
      PENDING: 'warn',
      TAKEN: 'primary',
      SKIPPED: undefined,
      SNOOZED: 'accent',
    };
    return map[status];
  }
}
