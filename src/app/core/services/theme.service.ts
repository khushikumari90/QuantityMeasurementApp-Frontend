import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly key = 'qma-theme';
  private readonly themeSubject = new BehaviorSubject<'light' | 'dark'>('dark');
  readonly theme$ = this.themeSubject.asObservable();

  constructor() {
    const savedTheme = (localStorage.getItem(this.key) as 'light' | 'dark' | null) ?? 'dark';
    this.applyTheme(savedTheme);
  }

  toggleTheme(): void {
    this.applyTheme(this.themeSubject.value === 'light' ? 'dark' : 'light');
  }

  getTheme(): 'light' | 'dark' {
    return this.themeSubject.value;
  }

  private applyTheme(theme: 'light' | 'dark'): void {
    document.body.classList.toggle('dark-theme', theme === 'dark');
    localStorage.setItem(this.key, theme);
    this.themeSubject.next(theme);
  }
}
