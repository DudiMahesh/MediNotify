import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginationMeta } from '../models/api-response.model';
import { Medicine, MedicineListQuery, MedicinePayload } from '../models/medicine.model';

export interface MedicineListResult {
  medicines: Medicine[];
  meta: PaginationMeta;
}

/** CRUD for the authenticated user's own medicines. */
@Injectable({ providedIn: 'root' })
export class MedicineService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/medicines`;

  list(query: MedicineListQuery = {}): Observable<MedicineListResult> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http
      .get<ApiResponse<{ medicines: Medicine[] }>>(this.baseUrl, { params })
      .pipe(map((res) => ({ medicines: res.data.medicines, meta: res.meta! })));
  }

  getById(id: string): Observable<Medicine> {
    return this.http
      .get<ApiResponse<{ medicine: Medicine }>>(`${this.baseUrl}/${id}`)
      .pipe(map((res) => res.data.medicine));
  }

  create(payload: MedicinePayload): Observable<Medicine> {
    return this.http
      .post<ApiResponse<{ medicine: Medicine }>>(this.baseUrl, payload)
      .pipe(map((res) => res.data.medicine));
  }

  update(id: string, payload: Partial<MedicinePayload>): Observable<Medicine> {
    return this.http
      .patch<ApiResponse<{ medicine: Medicine }>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((res) => res.data.medicine));
  }

  remove(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}`);
  }
}
