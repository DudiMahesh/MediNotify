import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { AdminService, SystemStats } from '../../core/services/admin.service';
import { ReportService } from '../../core/services/report.service';
import { User } from '../../core/models/user.model';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatTableModule,
    MatChipsModule
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);
  private reportService = inject(ReportService);
  protected theme = inject(ThemeService);

  stats = signal<SystemStats | null>(null);
  latestUsers = signal<User[]>([]);
  loadingStats = signal(true);
  loadingUsers = signal(true);
  isExporting = signal(false);
  
  displayedColumns = ['avatar', 'name', 'email', 'status', 'joined', 'actions'];

  ngOnInit() {
    this.loadStats();
    this.loadUsers();
  }

  loadStats() {
    this.adminService.getSystemStats().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.loadingStats.set(false);
      },
      error: () => this.loadingStats.set(false)
    });
  }

  loadUsers() {
    this.adminService.listUsers({ page: 1, limit: 5 }).subscribe({
      next: (res) => {
        this.latestUsers.set(res.users);
        this.loadingUsers.set(false);
      },
      error: () => this.loadingUsers.set(false)
    });
  }

  downloadReport() {
    this.isExporting.set(true);
    this.reportService.downloadAdherenceReport().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `adherence_report_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.isExporting.set(false);
      },
      error: () => this.isExporting.set(false)
    });
  }
}
