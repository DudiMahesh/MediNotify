import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { MedicineCategory } from '../models/medicine.model';

/**
 * Medicine categories. Listing is available to any authenticated user;
 * create/update/delete are admin-only on the backend (Step 14 admin UI).
 */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categories`;

  list(): Observable<MedicineCategory[]> {
    return this.http
      .get<ApiResponse<{ categories: MedicineCategory[] }>>(this.baseUrl)
      .pipe(map((res) => res.data.categories));
  }
}
