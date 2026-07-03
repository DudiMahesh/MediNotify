import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ReminderService } from '../../core/services/reminder.service';
import { MedicineService } from '../../core/services/medicine.service';
import { Dose } from '../../core/models/reminder.model';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    RouterLink
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  protected auth = inject(AuthService);
  protected theme = inject(ThemeService);
  private reminderService = inject(ReminderService);
  private medicineService = inject(MedicineService);

  todayDoses = signal<Dose[]>([]);
  totalMedicines = signal(0);
  loading = signal(true);

  greeting = signal('');
  currentDate = signal(new Date());

  ngOnInit() {
    this.setGreeting();
    this.loadDashboardData();
  }

  setGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting.set('Good morning');
    else if (hour < 18) this.greeting.set('Good afternoon');
    else this.greeting.set('Good evening');
  }

  loadDashboardData() {
    const today = new Date().toISOString().split('T')[0];
    
    // Fetch today's doses
    this.reminderService.listDoses({ date: today }).subscribe({
      next: (doses) => {
        this.todayDoses.set(doses);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    // Fetch total medicines
    this.medicineService.list().subscribe(res => {
      this.totalMedicines.set(res.meta.total);
    });
  }

  get adherenceRate(): number {
    const doses = this.todayDoses();
    if (!doses.length) return 0;
    const taken = doses.filter(d => d.status === 'TAKEN').length;
    return Math.round((taken / doses.length) * 100);
  }

  get nextDose(): Dose | undefined {
    return this.todayDoses()
      .filter(d => d.status === 'PENDING')
      .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime())[0];
  }
}
