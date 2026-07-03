import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Dose, DoseStatus, Reminder, ReminderPayload } from '../models/reminder.model';

export interface DoseListQuery {
  status?: DoseStatus;
  date?: string; // YYYY-MM-DD
  from?: string;
  to?: string;
}

/**
 * Reminders + doses for the authenticated user.
 * Doses live under /reminders/doses on the backend.
 */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reminders`;

  // ─── Reminders ───────────────────────────────────────────────
  listReminders(medicineId?: string): Observable<Reminder[]> {
    let params = new HttpParams();
    if (medicineId) params = params.set('medicineId', medicineId);
    return this.http
      .get<ApiResponse<{ reminders: Reminder[] }>>(this.baseUrl, { params })
      .pipe(map((res) => res.data.reminders));
  }

  createReminder(payload: ReminderPayload): Observable<Reminder> {
    return this.http
      .post<ApiResponse<{ reminder: Reminder }>>(this.baseUrl, payload)
      .pipe(map((res) => res.data.reminder));
  }

  updateReminder(id: string, payload: Partial<ReminderPayload>): Observable<Reminder> {
    return this.http
      .patch<ApiResponse<{ reminder: Reminder }>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.data.reminder));
  }

  deleteReminder(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}`);
  }

  // ─── Doses ───────────────────────────────────────────────────
  listDoses(query: DoseListQuery = {}): Observable<Dose[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params = params.set(key, value);
    }
    return this.http
      .get<ApiResponse<{ doses: Dose[] }>>(`${this.baseUrl}/doses`, { params })
      .pipe(map((res) => res.data.doses));
  }

  markDose(id: string, status: 'TAKEN' | 'SKIPPED'): Observable<Dose> {
    return this.http
      .patch<ApiResponse<{ dose: Dose }>>(`${this.baseUrl}/doses/${id}`, { status })
      .pipe(map((res) => res.data.dose));
  }

  snoozeDose(id: string, minutes: number): Observable<Dose> {
    return this.http
      .patch<ApiResponse<{ dose: Dose }>>(`${this.baseUrl}/doses/${id}/snooze`, { minutes })
      .pipe(map((res) => res.data.dose));
  }
}
