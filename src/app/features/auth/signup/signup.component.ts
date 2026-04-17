import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoadingService } from '../../../core/services/loading.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent implements OnInit {
  authServiceAvailable = true;

  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    username: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private loadingService: LoadingService,
    private toastService: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.checkAvailability().subscribe((isAvailable) => this.authServiceAvailable = isAvailable);
  }

  signup(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.form.value.password !== this.form.value.confirmPassword) {
      this.toastService.show('Password and confirm password must match', 'error');
      return;
    }

    this.loadingService.show();
    this.authService.signup(this.form.getRawValue() as {
      fullName: string;
      username: string;
      password: string;
      confirmPassword: string;
    })
      .pipe(finalize(() => this.loadingService.hide()))
      .subscribe({
        next: (response) => {
          this.toastService.show(response.message, 'success');
          this.router.navigate(['/dashboard']);
        },
        error: (error) => this.toastService.show(this.getErrorMessage(error), 'error')
      });
  }

  private getErrorMessage(error: { status?: number; error?: { message?: string } }): string {
    if (error.status === 0) {
      return 'Signup failed because user-service is not reachable on port 8082.';
    }

    return error.error?.message ?? 'Signup failed';
  }
}
