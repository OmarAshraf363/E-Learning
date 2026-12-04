import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { NotifyService } from '../../../../core/ui/notify.service';
import { UsersStore } from '../data-access/users.store';
import { UserListItem } from '../models/user';

/** Users table (Key Screens "AdminUsers" artboard), filtered by type (?filter=Student|Instructor) and a search box. */
@Component({
  selector: 'app-users-page',
  imports: [RouterLink],
  templateUrl: './users-page.component.html',
})
export class UsersPageComponent {
  readonly store = inject(UsersStore);
  private readonly notify = inject(NotifyService);
  /** Business rule (second plan): an admin can't delete or lock their own account. */
  readonly myId = inject(AuthService).user()?.id;

  /** ?filter=Student | Instructor */
  readonly filter = input<string>();
  /** Client-side search over the loaded rows. */
  readonly query = signal('');
  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const users = this.store.items();
    return q ? users.filter((u) => `${u.fullName} ${u.userName} ${u.email}`.toLowerCase().includes(q)) : users;
  });

  initials(user: UserListItem): string {
    const name = (user.fullName || user.userName || '?').trim();
    const parts = name.split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  constructor() {
    effect(() => void this.store.load({ filter: this.filter() }));
  }

  async remove(user: UserListItem): Promise<void> {
    if (!(await this.notify.confirm('Are you sure you want to delete this user?'))) return;
    await this.store.remove(user.id);
    this.notify.success('User deleted.');
  }

  toggleLock(user: UserListItem): void {
    void this.store.setLocked(user, !user.isLockedOut);
  }
}
