import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { UserMenuComponent } from '../shared/user-menu.component';
import { CatalogApi } from '../../features/public/data-access/catalog.api';
import { CartStore } from '../../features/cart/data-access/cart.store';

/** Public storefront layout: brand-deep top bar, page, footer. */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, UserMenuComponent],
  templateUrl: './public-layout.component.html',
})
export class PublicLayoutComponent {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartStore);
  private readonly router = inject(Router);

  readonly menuOpen = signal(false);
  /** Legacy Categories view component: departments with their courses. */
  readonly navCategories = toSignal(inject(CatalogApi).navCategories(), { initialValue: [] });
  search = '';

  constructor() {
    // Close the phone menu after each navigation.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.menuOpen.set(false));
  }

  onSearch(): void {
    void this.router.navigate(['/courses'], { queryParams: { search: this.search || null } });
  }
}
