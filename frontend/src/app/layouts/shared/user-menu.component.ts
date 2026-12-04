import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FileUrlPipe } from '../../shared/pipes/file-url.pipe';

/**
 * Signed-in user: avatar (links to the profile) and a Log out button; guests get Log in / Register.
 * `variant="sidebar"` adds the name and role for the instructor and admin side bars.
 */
@Component({
  selector: 'app-user-menu',
  imports: [RouterLink, FileUrlPipe],
  template: `
    @if (auth.user(); as user) {
      <div class="bf-user-menu" [class.bf-sidebar-user]="variant() === 'sidebar'">
        <a routerLink="/account" class="bf-user-avatar" [title]="'Your profile: ' + displayName()">
          @if (user.picture) {
            <img class="bf-avatar" [src]="user.picture | fileUrl" alt="" />
          } @else {
            <span class="bf-avatar" aria-hidden="true">{{ initials() }}</span>
          }
          <span class="visually-hidden">Your profile</span>
        </a>
        @if (variant() === 'sidebar') {
          <div>
            <strong>{{ displayName() }}</strong>
            <span class="bf-sidebar-role">{{ role() }}</span>
          </div>
        }
        <button type="button" class="bf-icon-btn" title="Logout" aria-label="Log out" (click)="auth.logout()">
          <i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>
        </button>
      </div>
    } @else {
      <div class="bf-user-menu">
        <a class="btn btn-sm btn-outline-light" routerLink="/auth/login">Log in</a>
        <a class="btn btn-sm btn-amber" routerLink="/auth/register">Register</a>
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .bf-user-menu { display: flex; align-items: center; gap: var(--bf-space-2); }
    .bf-user-avatar { display: inline-flex; border-radius: var(--bf-radius-pill); }
  `,
})
export class UserMenuComponent {
  readonly auth = inject(AuthService);
  readonly variant = input<'topbar' | 'sidebar'>('topbar');

  readonly displayName = computed(() => {
    const user = this.auth.user();
    return user?.fullName || user?.userName || '';
  });

  readonly initials = computed(() =>
    this.displayName()
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join(''),
  );

  readonly role = computed(() => (this.auth.user()?.roles ?? [])[0] ?? '');
}
