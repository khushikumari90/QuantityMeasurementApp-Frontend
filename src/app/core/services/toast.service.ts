import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toastSubject = new BehaviorSubject<ToastState | null>(null);
  readonly toast$ = this.toastSubject.asObservable();

  show(message: string, type: ToastState['type'] = 'info'): void {
    this.toastSubject.next({ message, type });
    window.setTimeout(() => this.toastSubject.next(null), 2800);
  }
}
