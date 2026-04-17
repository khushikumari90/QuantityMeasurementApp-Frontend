import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HistoryItem } from '../models/history.model';
import { MeasurementRequest, MeasurementResponse } from '../models/measurement.model';

@Injectable({ providedIn: 'root' })
export class MeasurementService {
  private readonly apiUrl = `${environment.measurementApiUrl}/measurement`;

  constructor(private http: HttpClient) {}

  compare(payload: MeasurementRequest): Observable<MeasurementResponse> {
    return this.http.post<MeasurementResponse>(`${this.apiUrl}/compare`, payload);
  }

  convert(payload: MeasurementRequest): Observable<MeasurementResponse> {
    return this.http.post<MeasurementResponse>(`${this.apiUrl}/convert`, payload);
  }

  calculate(operation: string, payload: MeasurementRequest): Observable<MeasurementResponse> {
    return this.http.post<MeasurementResponse>(`${this.apiUrl}/${operation}`, payload);
  }

  getHistory(): Observable<HistoryItem[]> {
    return this.http.get<HistoryItem[]>(`${this.apiUrl}/history`);
  }

  clearHistory(): Observable<{ status: number; message: string }> {
    return this.http.delete<{ status: number; message: string }>(`${this.apiUrl}/history`);
  }
}
