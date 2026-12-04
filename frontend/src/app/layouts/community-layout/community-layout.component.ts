import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { UserMenuComponent } from '../shared/user-menu.component';

/** Community layout: the top bar with a way back to each role's own area. */
@Component({
  selector: 'app-community-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, UserMenuComponent],
  template: `
    <header class="bf-topbar bf-on-deep">
      <div class="bf-topbar-inner">
        <a [routerLink]="home()" class="bf-wordmark" aria-label="BFCAI home">BFC<span>ai</span></a>
        <nav class="bf-nav" aria-label="Main">
          @if (auth.hasRole('Student')) {
            <a routerLink="/student" class="d-none d-md-inline">Dashboard</a>
            <a routerLink="/student/courses" class="d-none d-md-inline">My courses</a>
          } @else {
            <a [routerLink]="home()" class="d-none d-md-inline">Dashboard</a>
          }
          <a routerLink="/courses" class="d-none d-md-inline">Explore</a>
          <a routerLink="/community" routerLinkActive="active">Communities</a>
        </nav>
        <div class="bf-topbar-end"><app-user-menu /></div>
      </div>
    </header>
    <main class="bf-main layout-community">
      <router-outlet />
    </main>
  `,
})
export class CommunityLayoutComponent {
  readonly auth = inject(AuthService);
  readonly home = computed(() => (this.auth.hasRole('Student') ? '/student' : this.auth.homeUrl()));
}
