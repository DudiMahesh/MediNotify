import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reports`;

  downloadAdherenceReport() {
    return this.http.get(`${this.baseUrl}/adherence/csv`, { responseType: 'blob' });
  }
}
