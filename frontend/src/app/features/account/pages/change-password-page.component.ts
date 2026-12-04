import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NotifyService } from '../../../core/ui/notify.service';
import { FormErrorsComponent } from '../../../shared/components/form-errors.component';
import { applyServerErrors } from '../../../shared/forms.util';
import { matchValidator } from '../../../shared/validators';
import { AccountApi } from '../data-access/account.api';

/** Legacy Identity/Account/Manage/ChangePassword. */
@Component({
  selector: 'app-change-password-page',
  imports: [ReactiveFormsModule, FormErrorsComponent],
  template: `
    <form class="bf-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <h2 class="bf-panel-title m-0">Change password</h2>
      @for (message of generalErrors(); track message) {
        <div class="alert alert-danger m-0" role="alert">{{ message }}</div>
      }
      <div>
        <label for="oldPassword" class="form-label">Current password</label>
        <input id="oldPassword" type="password" formControlName="oldPassword" class="form-control" autocomplete="current-password" />
        <app-form-errors [control]="form.controls.oldPassword" />
      </div>
      <div>
        <label for="newPassword" class="form-label">New password</label>
        <input id="newPassword" type="password" formControlName="newPassword" class="form-control" autocomplete="new-password" />
        <app-form-errors [control]="form.controls.newPassword" />
      </div>
      <div>
        <label for="confirmPassword" class="form-label">Confirm new password</label>
        <input id="confirmPassword" type="password" formControlName="confirmPassword" class="form-control" autocomplete="new-password" />
        <app-form-errors [control]="form.controls.confirmPassword" />
      </div>
      <div><button type="submit" class="btn btn-primary" [disabled]="saving()">Update password</button></div>
    </form>
  `,
})
export class ChangePasswordPageComponent {
  private readonly api = inject(AccountApi);
  private readonly notify = inject(NotifyService);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      oldPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      confirmPassword: [''],
    },
    { validators: matchValidator('newPassword', 'confirmPassword', 'The new password and confirmation password do not match.') },
  );
  readonly saving = signal(false);
  readonly generalErrors = signal<string[]>([]);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.api.changePassword(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.notify.success('Your password has been changed.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.generalErrors.set(applyServerErrors(this.form, err));
      },
    });
  }
}
