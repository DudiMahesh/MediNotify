import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginationMeta } from '../models/api-response.model';
import { Prescription, PrescriptionMeta } from '../models/prescription.model';

export interface PrescriptionListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PrescriptionPage {
  prescriptions: Prescription[];
  meta: PaginationMeta;
}

/** Prescriptions (image uploads) for the authenticated user. */
@Injectable({ providedIn: 'root' })
export class PrescriptionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/prescriptions`;

  list(query: PrescriptionListQuery = {}): Observable<PrescriptionPage> {
    let params = new HttpParams();
    if (query.page) params = params.set('page', query.page);
    if (query.limit) params = params.set('limit', query.limit);
    if (query.search) params = params.set('search', query.search);

    return this.http
      .get<ApiResponse<{ prescriptions: Prescription[] }>>(this.baseUrl, { params })
      .pipe(
        map((res) => ({
          prescriptions: res.data.prescriptions,
          meta: res.meta as PaginationMeta,
        }))
      );
  }

  /** Upload a new prescription image with optional title/notes. */
  create(file: File, meta: PrescriptionMeta = {}): Observable<Prescription> {
    return this.http
      .post<ApiResponse<{ prescription: Prescription }>>(this.baseUrl, this.toFormData(file, meta))
      .pipe(map((res) => res.data.prescription));
  }

  /** Update title/notes and optionally replace the image. */
  update(id: string, meta: PrescriptionMeta, file?: File): Observable<Prescription> {
    return this.http
      .patch<ApiResponse<{ prescription: Prescription }>>(
        `${this.baseUrl}/${id}`,
        this.toFormData(file, meta)
      )
      .pipe(map((res) => res.data.prescription));
  }

  remove(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}`);
  }

  private toFormData(file: File | undefined, meta: PrescriptionMeta): FormData {
    const form = new FormData();
    if (file) form.append('image', file);
    if (meta.title !== undefined) form.append('title', meta.title);
    if (meta.notes !== undefined) form.append('notes', meta.notes);
    return form;
  }
}
