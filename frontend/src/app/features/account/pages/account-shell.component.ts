import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Account pages: tabs (profile, password) above the selected form. */
@Component({
  selector: 'app-account-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="bf-page bf-page-narrow">
      <header class="bf-page-head">
        <div>
          <h1>Your account</h1>
          <p>Update your profile and password.</p>
        </div>
      </header>
      <nav class="nav nav-tabs mb-4" aria-label="Account">
        <a class="nav-link" routerLink="/account" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Profile</a>
        <a class="nav-link" routerLink="/account/password" routerLinkActive="active" ariaCurrentWhenActive="page">Password</a>
      </nav>
      <div class="bf-panel bf-account-panel">
        <router-outlet />
      </div>
    </div>
  `,
})
export class AccountShellComponent {}
