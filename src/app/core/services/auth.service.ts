import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthRequest, AuthResponse, CurrentUser, SignupRequest } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.authApiUrl}/auth`;
  private readonly tokenKey = 'qma-token';
  private readonly userKey = 'qma-user';
  private readonly storages: Storage[] = [localStorage, sessionStorage];
  private readonly userSubject = new BehaviorSubject<CurrentUser | null>(this.getStoredUser());
  readonly currentUser$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  login(payload: AuthRequest, rememberMe = true): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, payload).pipe(
      tap((response) => this.setSession(response, false, rememberMe))
    );
  }

  signup(payload: SignupRequest, rememberMe = true): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, payload).pipe(
      tap((response) => this.setSession(response, false, rememberMe))
    );
  }

  googleLogin(credential: string, rememberMe = true): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/google`, { credential }).pipe(
      tap((response) => this.setSession(response, false, rememberMe))
    );
  }

  checkAvailability(): Observable<boolean> {
    return this.http.get(`${this.apiUrl}/me`, {
      observe: 'response',
      responseType: 'text'
    }).pipe(
      map(() => true),
      catchError((error: { status?: number }) => of(error.status === 401))
    );
  }

  continueAsGuest(): void {
    this.clearSession();
    const guestUser: CurrentUser = {
      username: 'guest@local',
      fullName: 'Guest User',
      provider: 'GUEST',
      isGuest: true
    };
    sessionStorage.setItem(this.userKey, JSON.stringify(guestUser));
    this.userSubject.next(guestUser);
  }

  logout(): void {
    this.clearSession();
    this.userSubject.next(null);
  }

  getToken(): string | null {
    return this.getStoredValue(this.tokenKey);
  }

  getCurrentUser(): CurrentUser | null {
    return this.userSubject.value;
  }

  hasSession(): boolean {
    return !!this.getCurrentUser();
  }

  isGuest(): boolean {
    return this.getCurrentUser()?.isGuest ?? false;
  }

  private setSession(response: AuthResponse, isGuest: boolean, rememberMe: boolean): void {
    this.clearSession();

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(this.tokenKey, response.token);
    const currentUser: CurrentUser = {
      username: response.username,
      fullName: response.fullName,
      provider: response.provider,
      isGuest
    };
    storage.setItem(this.userKey, JSON.stringify(currentUser));
    this.userSubject.next(currentUser);
  }

  private getStoredUser(): CurrentUser | null {
    const rawUser = this.getStoredValue(this.userKey);
    return rawUser ? (JSON.parse(rawUser) as CurrentUser) : null;
  }

  private clearSession(): void {
    this.storages.forEach((storage) => {
      storage.removeItem(this.tokenKey);
      storage.removeItem(this.userKey);
    });
  }

  private getStoredValue(key: string): string | null {
    for (const storage of this.storages) {
      const value = storage.getItem(key);
      if (value) {
        return value;
      }
    }

    return null;
  }
}
