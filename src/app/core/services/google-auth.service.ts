import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme: string;
              size: string;
              width: number;
              shape: string;
            }
          ) => void;
        };
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  async initialize(buttonId: string, callback: (credential: string) => void): Promise<boolean> {
    const googleAccounts = await this.waitForGoogleAccounts();
    if (!googleAccounts) {
      return false;
    }

    googleAccounts.initialize({
      client_id: environment.googleClientId,
      callback: (response: { credential?: string }) => {
        if (response.credential) {
          callback(response.credential);
        }
      }
    });

    const buttonElement = document.getElementById(buttonId);
    if (!buttonElement) {
      return false;
    }

    buttonElement.innerHTML = '';
    googleAccounts.renderButton(buttonElement, {
      theme: 'outline',
      size: 'large',
      width: 280,
      shape: 'pill'
    });

    return true;
  }

  private waitForGoogleAccounts(attempt = 0): Promise<NonNullable<typeof window.google>['accounts']['id'] | null> {
    const googleAccounts = window.google?.accounts?.id;
    if (googleAccounts) {
      return Promise.resolve(googleAccounts);
    }

    if (attempt >= 20) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      window.setTimeout(() => {
        resolve(this.waitForGoogleAccounts(attempt + 1));
      }, 250);
    });
  }
}
