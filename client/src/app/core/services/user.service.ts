import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { User } from '../models/user.model';
import { AuthService } from './auth.service';

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * User profile operations (operates on the authenticated user's own account).
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/users/me`;

  getProfile(): Observable<User> {
    return this.http.get<ApiResponse<{ user: User }>>(this.baseUrl).pipe(
      tap((res) => this.authService.updateCurrentUser(res.data.user)),
      map((res) => res.data.user)
    );
  }

  updateProfile(payload: UpdateProfileRequest): Observable<User> {
    return this.http.patch<ApiResponse<{ user: User }>>(this.baseUrl, payload).pipe(
      tap((res) => this.authService.updateCurrentUser(res.data.user)),
      map((res) => res.data.user)
    );
  }

  changePassword(payload: ChangePasswordRequest): Observable<ApiResponse<null>> {
    return this.http.patch<ApiResponse<null>>(`${this.baseUrl}/password`, payload);
  }

  uploadAvatar(file: File): Observable<User> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<ApiResponse<{ user: User }>>(`${this.baseUrl}/avatar`, formData).pipe(
      tap((res) => this.authService.updateCurrentUser(res.data.user)),
      map((res) => res.data.user)
    );
  }

  removeAvatar(): Observable<User> {
    return this.http.delete<ApiResponse<{ user: User }>>(`${this.baseUrl}/avatar`).pipe(
      tap((res) => this.authService.updateCurrentUser(res.data.user)),
      map((res) => res.data.user)
    );
  }

  deleteAccount(): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(this.baseUrl);
  }
}
