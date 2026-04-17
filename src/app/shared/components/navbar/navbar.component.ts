import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CurrentUser } from '../../../core/models/auth.model';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  @Input() currentUser: CurrentUser | null = null;
  @Output() logoutClicked = new EventEmitter<void>();

  constructor(public themeService: ThemeService) {}

  get currentThemeLabel(): string {
    return this.themeService.getTheme() === 'light' ? 'Light' : 'Dark';
  }

  get currentThemeIcon(): string {
    return this.themeService.getTheme() === 'light' ? '\u2600' : '\u263d';
  }
}
