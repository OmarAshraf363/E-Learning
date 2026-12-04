import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { UserMenuComponent } from './user-menu.component';

export interface SideNavItem {
  label: string;
  icon: string;
  link: string;
  query?: Record<string, string>;
  /** Match the link exactly (the area's dashboard). */
  exact?: boolean;
}

/**
 * Brand-deep side bar shell shared by the instructor and admin areas.
 * Below 992px the side bar becomes a drawer opened from a slim top bar.
 *   <app-sidebar-shell area="Instructor" [nav]="nav"><router-outlet /></app-sidebar-shell>
 */
@Component({
  selector: 'app-sidebar-shell',
  imports: [RouterLink, RouterLinkActive, UserMenuComponent],
  template: `
    <div class="bf-shell">
      <header class="bf-shell-bar bf-on-deep">
        <button type="button" class="bf-icon-btn" aria-label="Menu" [attr.aria-expanded]="open()" aria-controls="side-nav"
                (click)="open.set(true)">
          <i class="fa-solid fa-bars" aria-hidden="true"></i>
        </button>
        <a [routerLink]="home()" class="bf-wordmark">BFC<span>ai</span></a>
      </header>

      <aside class="bf-sidebar bf-on-deep" id="side-nav" [class.open]="open()">
        <a [routerLink]="home()" class="bf-wordmark">BFC<span>ai</span><span class="bf-sidebar-area">{{ area() }}</span></a>
        <nav class="bf-side-nav" [attr.aria-label]="area()">
          @for (item of nav(); track item.label) {
            <a [routerLink]="item.link" [queryParams]="item.query" routerLinkActive="active"
               [routerLinkActiveOptions]="item.exact || item.query ? { exact: true } : { exact: false }">
              <i [class]="item.icon" aria-hidden="true"></i>{{ item.label }}
            </a>
          }
          <a routerLink="/community"><i class="fa-solid fa-comments" aria-hidden="true"></i>Communities</a>
        </nav>
        <app-user-menu variant="sidebar" />
      </aside>

      @if (open()) {
        <button type="button" class="bf-sidebar-scrim d-lg-none" aria-label="Close menu" (click)="open.set(false)"></button>
      }

      <main class="bf-shell-content" [class]="contentClass()">
        <ng-content />
      </main>
    </div>
  `,
})
export class SidebarShellComponent {
  readonly area = input.required<string>();
  readonly home = input.required<string>();
  readonly nav = input.required<SideNavItem[]>();
  /** Extra classes for the content area (legacy page styles while a page is being redesigned). */
  readonly contentClass = input('');

  readonly open = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.open.set(false));
  }
}
