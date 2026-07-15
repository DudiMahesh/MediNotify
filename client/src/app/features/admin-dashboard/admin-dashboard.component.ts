import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule, MatTabChangeEvent } from '@angular/material/tabs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatInputModule } from '@angular/material/input';
import { AdminService, SystemStats, Category, Report } from '../../core/services/admin.service';
import { ReportService } from '../../core/services/report.service';
import { User } from '../../core/models/user.model';
import { PaginationMeta } from '../../core/models/api-response.model';
import { debounceTime, Subject } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatTableModule,
    MatTabsModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatInputModule,
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);
  private reportService = inject(ReportService);

  // Stats
  stats         = signal<SystemStats | null>(null);

  // Users tab
  users         = signal<User[]>([]);
  userMeta      = signal<PaginationMeta | null>(null);
  loadingUsers  = signal(true);
  deleteTarget  = signal<User | null>(null);
  deleting      = signal(false);
  userColumns   = ['avatar', 'name', 'email', 'status', 'joined', 'actions'];

  // Categories tab
  categories         = signal<Category[]>([]);
  loadingCategories  = signal(false);
  categoriesLoaded   = false;

  // Reports tab
  reports         = signal<Report[]>([]);
  loadingReports  = signal(false);
  reportsLoaded   = false;

  // Export
  isExporting = signal(false);

  // Search debounce
  private searchSubject = new Subject<string>();
  private currentSearch = '';
  private currentPage   = 1;

  reportColumns = ['title', 'user', 'period', 'created', 'download'];

  ngOnInit() {
    this.loadStats();
    this.loadUsers();

    this.searchSubject.pipe(debounceTime(350)).subscribe(term => {
      this.currentSearch = term;
      this.currentPage = 1;
      this.loadUsers();
    });
  }

  loadStats() {
    this.adminService.getSystemStats().subscribe({
      next: data => this.stats.set(data),
      error: () => {}
    });
  }

  loadUsers(page = this.currentPage) {
    this.loadingUsers.set(true);
    this.adminService.listUsers({ page, limit: 10, search: this.currentSearch }).subscribe({
      next: res => {
        this.users.set(res.users);
        this.userMeta.set(res.meta);
        this.loadingUsers.set(false);
      },
      error: () => this.loadingUsers.set(false)
    });
  }

  searchUsers(term: string) {
    this.searchSubject.next(term);
  }

  onUserPage(event: PageEvent) {
    this.currentPage = event.pageIndex + 1;
    this.loadUsers(this.currentPage);
  }

  toggleStatus(user: User) {
    const next = user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    this.adminService.updateUserStatus(user.id, next).subscribe({
      next: updated => {
        this.users.update(list =>
          list.map(u => u.id === updated.id ? { ...u, status: updated.status } : u)
        );
      }
    });
  }

  confirmDelete(user: User) {
    this.deleteTarget.set(user);
  }

  executeDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.adminService.deleteUser(target.id).subscribe({
      next: () => {
        this.users.update(list => list.filter(u => u.id !== target.id));
        this.deleteTarget.set(null);
        this.deleting.set(false);
        this.loadStats(); // refresh counts
      },
      error: () => this.deleting.set(false)
    });
  }

  // Lazy load categories / reports on tab switch
  onTabChange(event: MatTabChangeEvent) {
    if (event.index === 1 && !this.categoriesLoaded) {
      this.loadCategories();
    }
    if (event.index === 2 && !this.reportsLoaded) {
      this.loadReports();
    }
  }

  loadCategories() {
    this.loadingCategories.set(true);
    this.adminService.listCategories().subscribe({
      next: cats => {
        this.categories.set(cats);
        this.loadingCategories.set(false);
        this.categoriesLoaded = true;
      },
      error: () => this.loadingCategories.set(false)
    });
  }

  loadReports() {
    this.loadingReports.set(true);
    this.adminService.listReports().subscribe({
      next: rpts => {
        this.reports.set(rpts);
        this.loadingReports.set(false);
        this.reportsLoaded = true;
      },
      error: () => this.loadingReports.set(false)
    });
  }

  encodeUri(name: string) {
    return encodeURIComponent(name);
  }

  downloadReport() {
    this.isExporting.set(true);
    this.reportService.downloadAdherenceReport().subscribe({
      next: blob => {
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
