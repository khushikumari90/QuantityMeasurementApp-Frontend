import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { GoogleAuthService } from '../../../core/services/google-auth.service';
import { LoadingService } from '../../../core/services/loading.service';
import { ToastService } from '../../../core/services/toast.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  googleButtonAvailable = true;
  authServiceAvailable = true;

  readonly form = this.fb.group({
    username: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [true, [Validators.required]]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private googleAuthService: GoogleAuthService,
    private loadingService: LoadingService,
    private toastService: ToastService,
    private themeService: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.checkAvailability().subscribe((isAvailable) => this.authServiceAvailable = isAvailable);

    void this.googleAuthService
      .initialize('google-login-button', (credential) => this.handleGoogleLogin(credential))
      .then((isReady) => this.googleButtonAvailable = isReady);
  }

  get currentTheme(): 'light' | 'dark' {
    return this.themeService.getTheme();
  }

  get currentThemeIcon(): string {
    return this.currentTheme === 'light' ? '\u2600' : '\u263d';
  }

  login(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loadingService.show();
    const formValue = this.form.getRawValue();

    this.authService.login(
      {
        username: String(formValue.username),
        password: String(formValue.password)
      },
      Boolean(formValue.rememberMe)
    )
      .pipe(finalize(() => this.loadingService.hide()))
      .subscribe({
        next: (response) => {
          this.toastService.show(response.message, 'success');
          this.router.navigate(['/dashboard']);
        },
        error: (error) => this.toastService.show(this.getErrorMessage(error, 'Login failed'), 'error')
      });
  }

  loginAsGuest(): void {
    this.authService.continueAsGuest();
    this.toastService.show('Continuing as guest. History will not be saved.', 'info');
    this.router.navigate(['/dashboard']);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  private handleGoogleLogin(credential: string): void {
    this.loadingService.show();
    this.authService.googleLogin(credential, Boolean(this.form.controls.rememberMe.value))
      .pipe(finalize(() => this.loadingService.hide()))
      .subscribe({
        next: () => {
          this.toastService.show('Google login successful', 'success');
          this.router.navigate(['/dashboard']);
        },
        error: (error) => this.toastService.show(this.getErrorMessage(error, 'Google login failed'), 'error')
      });
  }

  private getErrorMessage(error: { status?: number; error?: { message?: string } }, fallback: string): string {
    if (error.status === 0) {
      return 'Backend auth service is not reachable on port 8082. Start user-service and MySQL first.';
    }

    return error.error?.message ?? fallback;
  }
}
