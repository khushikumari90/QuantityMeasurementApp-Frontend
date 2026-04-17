import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { CurrentUser } from '../../core/models/auth.model';
import { HistoryItem } from '../../core/models/history.model';
import { ArithmeticOperation, DashboardTab, MeasurementCategory, MeasurementRequest, MeasurementResponse } from '../../core/models/measurement.model';
import { AuthService } from '../../core/services/auth.service';
import { LoadingService } from '../../core/services/loading.service';
import { MeasurementService } from '../../core/services/measurement.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { UNIT_OPTIONS } from '../../shared/constants/units';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  readonly tabs: DashboardTab[] = ['OVERVIEW', 'CONVERT', 'COMPARE', 'ARITHMETIC', 'HISTORY'];
  readonly arithmeticOperations: ArithmeticOperation[] = ['add', 'subtract', 'multiply', 'divide'];
  readonly categories: MeasurementCategory[] = ['LENGTH', 'WEIGHT', 'TEMPERATURE', 'VOLUME'];
  readonly tabMeta: Record<DashboardTab, { label: string; title: string; subtitle: string; accent: string; }> = {
    OVERVIEW: {
      label: 'Overview',
      title: 'Overview',
      subtitle: 'Your measurement dashboard',
      accent: '\u2302'
    },
    CONVERT: {
      label: 'Converter',
      title: 'Unit Converter',
      subtitle: 'Convert between compatible units in one step',
      accent: '\u21c4'
    },
    COMPARE: {
      label: 'Compare',
      title: 'Quantity Compare',
      subtitle: 'Compare two quantities side by side',
      accent: '\u2696'
    },
    ARITHMETIC: {
      label: 'Arithmetic',
      title: 'Arithmetic Operations',
      subtitle: 'Perform smart calculations on units',
      accent: '\u2211'
    },
    HISTORY: {
      label: 'History',
      title: 'History',
      subtitle: 'Review saved operations and recent activity',
      accent: '\u21ba'
    }
  };
  activeTab: DashboardTab = 'OVERVIEW';
  selectedCategory: MeasurementCategory = 'LENGTH';
  selectedArithmetic: ArithmeticOperation = 'add';
  units = UNIT_OPTIONS;
  currentUser: CurrentUser | null = null;
  result: MeasurementResponse | null = null;
  history: HistoryItem[] = [];
  guestHistory: HistoryItem[] = [];

  readonly form = this.fb.group({
    firstValue: [1, [Validators.required]],
    firstUnit: ['FEET', [Validators.required]],
    secondValue: [1, [Validators.required]],
    secondUnit: ['INCH', [Validators.required]]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private measurementService: MeasurementService,
    private loadingService: LoadingService,
    private themeService: ThemeService,
    private toastService: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.syncUnits();
    this.loadHistory();
  }

  get currentHeading(): { title: string; subtitle: string; accent: string; } {
    return this.tabMeta[this.activeTab];
  }

  get historyPreview(): HistoryItem[] {
    return this.history.slice(0, 4);
  }

  get currentTheme(): 'light' | 'dark' {
    return this.themeService.getTheme();
  }

  get currentThemeLabel(): string {
    return this.currentTheme === 'light' ? 'Light' : 'Dark';
  }

  get currentThemeIcon(): string {
    return this.currentTheme === 'light' ? '\u2600' : '\u263d';
  }

  get compareState(): 'left' | 'right' | 'equal' | 'idle' {
    if (this.activeTab !== 'COMPARE' || !this.result || this.result.error) {
      return 'idle';
    }

    const comparison = this.result.result.toLowerCase();

    if (comparison.includes('is equal to')) {
      return 'equal';
    }

    if (comparison.includes('is greater than')) {
      return 'left';
    }

    if (comparison.includes('is smaller than')) {
      return 'right';
    }

    return 'idle';
  }

  get compareScale(): { left: number; right: number; } {
    const firstValue = this.getComparableValue(
      Number(this.form.controls.firstValue.value),
      String(this.form.controls.firstUnit.value)
    );
    const secondValue = this.getComparableValue(
      Number(this.form.controls.secondValue.value),
      String(this.form.controls.secondUnit.value)
    );
    const max = Math.max(Math.abs(firstValue), Math.abs(secondValue), 1);

    if (max === 0) {
      return { left: 12, right: 12 };
    }

    return {
      left: Math.max(12, (Math.abs(firstValue) / max) * 100),
      right: Math.max(12, (Math.abs(secondValue) / max) * 100)
    };
  }

  get compareCopy(): string {
    if (this.activeTab !== 'COMPARE') {
      return 'Enter values to compare';
    }

    if (this.result?.error) {
      return this.result.error;
    }

    return this.result?.result ?? 'Enter values to compare';
  }

  setCategory(category: MeasurementCategory): void {
    this.selectedCategory = category;
    this.syncUnits();
  }

  setTab(tab: DashboardTab): void {
    this.activeTab = tab;
  }

  executeCurrentAction(): void {
    if (this.activeTab === 'OVERVIEW' || this.activeTab === 'HISTORY') {
      return;
    }

    const payload = this.buildPayload();
    this.loadingService.show();

    const request$ =
      this.activeTab === 'COMPARE'
        ? this.measurementService.compare(payload)
        : this.activeTab === 'ARITHMETIC'
          ? this.measurementService.calculate(this.selectedArithmetic, payload)
          : this.measurementService.convert(payload);

    request$
      .pipe(finalize(() => this.loadingService.hide()))
      .subscribe({
        next: (response) => {
          this.result = response;
          this.toastService.show('Operation completed successfully', 'success');
          this.appendGuestHistory(response);
          this.loadHistory();
        },
        error: (error) => {
          this.result = error.error;
          this.toastService.show(this.getErrorMessage(error), 'error');
        }
      });
  }

  loadHistory(): void {
    if (this.authService.isGuest()) {
      this.history = this.guestHistory;
      return;
    }

    this.measurementService.getHistory().subscribe({
      next: (history) => this.history = history,
      error: () => this.history = []
    });
  }

  clearHistory(): void {
    if (this.authService.isGuest()) {
      this.guestHistory = [];
      this.history = [];
      this.toastService.show('Guest history cleared from browser session', 'info');
      return;
    }

    this.measurementService.clearHistory().subscribe({
      next: () => {
        this.history = [];
        this.toastService.show('History cleared successfully', 'success');
      },
      error: () => this.toastService.show('Unable to clear history', 'error')
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  formatLabel(value: string): string {
    return value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  countHistory(type: 'convert' | 'compare' | 'calculate'): number {
    return this.history.filter((item) => {
      const operation = item.operationType.toLowerCase();

      if (type === 'calculate') {
        return ['add', 'subtract', 'multiply', 'divide'].some((keyword) => operation.includes(keyword));
      }

      return operation.includes(type);
    }).length;
  }

  private buildPayload(): MeasurementRequest {
    const formValue = this.form.getRawValue();
    return {
      thisQuantityDTO: {
        value: Number(formValue.firstValue),
        unit: String(formValue.firstUnit)
      },
      thatQuantityDTO: {
        value: Number(formValue.secondValue),
        unit: String(formValue.secondUnit)
      }
    };
  }

  private syncUnits(): void {
    const [firstUnit, secondUnit] = this.units[this.selectedCategory];
    this.form.patchValue({
      firstUnit,
      secondUnit
    });
  }

  private appendGuestHistory(response: MeasurementResponse): void {
    if (!this.authService.isGuest()) {
      return;
    }

    const item: HistoryItem = {
      id: Date.now(),
      operationType: response.operation,
      inputData: `${response.operand1}${response.operand2 ? ` | ${response.operand2}` : ''}`,
      outputData: response.result ?? response.error ?? 'No result',
      status: response.error ? 'FAILED' : 'SUCCESS',
      timestamp: new Date().toISOString(),
      username: 'guest@local'
    };

    this.guestHistory = [item, ...this.guestHistory].slice(0, 12);
    this.history = this.guestHistory;
  }

  private getErrorMessage(error: { status?: number; error?: { message?: string } }): string {
    if (error.status === 0) {
      return 'Measurement service is not reachable on port 8081. Start measurement-service and MySQL first.';
    }

    return error.error?.message ?? 'Operation failed';
  }

  private getComparableValue(value: number, unit: string): number {
    if (!Number.isFinite(value)) {
      return 0;
    }

    switch (unit) {
      case 'FEET':
        return value * 12;
      case 'INCH':
        return value;
      case 'YARDS':
        return value * 36;
      case 'CENTIMETER':
        return value / 2.54;
      case 'KILOGRAM':
        return value * 1000;
      case 'GRAM':
        return value;
      case 'POUND':
        return value * 453.59237;
      case 'CELSIUS':
        return value;
      case 'FAHRENHEIT':
        return (value - 32) * (5 / 9);
      case 'KELVIN':
        return value - 273.15;
      case 'LITRE':
        return value * 1000;
      case 'MILLILITRE':
        return value;
      case 'GALLON':
        return value * 3785.41;
      default:
        return value;
    }
  }
}
