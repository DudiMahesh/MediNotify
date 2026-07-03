import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

export interface ChatMessage {
  id: string;
  userId: string;
  sessionId?: string;
  role: 'USER' | 'ASSISTANT';
  message: string;
  tokens?: number;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ai`;

  getHistory(): Observable<ChatMessage[]> {
    return this.http
      .get<ApiResponse<{ history: ChatMessage[] }>>(`${this.baseUrl}/history`)
      .pipe(map(res => res.data.history));
  }

  sendMessage(message: string): Observable<ChatMessage> {
    return this.http
      .post<ApiResponse<{ message: ChatMessage }>>(`${this.baseUrl}/chat`, { message })
      .pipe(map(res => res.data.message));
  }
}
