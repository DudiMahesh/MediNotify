import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginationMeta } from '../models/api-response.model';
import { User } from '../models/user.model';

export interface SystemStats {
  users: { total: number; active: number };
  medicines: number;
  prescriptions: number;
  reminders: number;
}

export interface UserListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface UserListResult {
  users: User[];
  meta: PaginationMeta;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  getSystemStats(): Observable<SystemStats> {
    return this.http
      .get<ApiResponse<SystemStats>>(`${this.baseUrl}/stats`)
      .pipe(map(res => res.data));
  }

  listUsers(query: UserListQuery = {}): Observable<UserListResult> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params = params.set(key, String(value));
    }
    return this.http
      .get<ApiResponse<{ users: User[] }>>(`${this.baseUrl}/users`, { params })
      .pipe(map(res => ({ users: res.data.users, meta: res.meta! })));
  }

  updateUserStatus(id: string, status: 'ACTIVE' | 'BLOCKED'): Observable<User> {
    return this.http
      .patch<ApiResponse<{ user: User }>>(`${this.baseUrl}/users/${id}/status`, { status })
      .pipe(map(res => res.data.user));
  }
}
