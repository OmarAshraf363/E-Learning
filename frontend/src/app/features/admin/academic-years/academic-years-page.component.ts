import { Component, inject, Injectable, signal, TemplateRef, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { CrudStore } from '../../../core/state/crud-store';
import { NotifyService } from '../../../core/ui/notify.service';
import { FormErrorsComponent } from '../../../shared/components/form-errors.component';
import { applyServerErrors } from '../../../shared/forms.util';
import { AcademicYear, AcademicYearRequest, AcademicYearsApi } from './academic-years.api';

@Injectable({ providedIn: 'root' })
export class AcademicYearsStore extends CrudStore<AcademicYear, AcademicYearRequest> {
  constructor() {
    super(inject(AcademicYearsApi), (y) => y.id);
  }
}

/** Legacy Admin/AcadmicYear/Index + Upsert modal. */
@Component({
  selector: 'app-academic-years-page',
  imports: [ReactiveFormsModule, FormErrorsComponent],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>Academic years</h1>
        <p>Used by the class schedules.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="open()"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add New Academic Year</button>
    </header>
    <div class="bf-table-wrap bf-form-panel">
      <table class="table align-middle mb-0">
        <thead><tr><th scope="col" class="bf-num">ID</th><th scope="col">Year</th><th scope="col" class="text-end">Actions</th></tr></thead>
        <tbody>
          @for (year of store.items(); track year.id) {
            <tr>
              <td class="bf-num bf-muted">{{ year.id }}</td>
              <td class="fw-semibold">{{ year.yearName }}</td>
              <td>
                <div class="bf-actions">
                  <button type="button" class="btn btn-sm btn-quiet" (click)="open(year)">Edit</button>
                  <button type="button" class="btn btn-sm btn-quiet text-danger" (click)="remove(year.id)">Delete</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="3" class="text-center bf-muted py-4">No academic years yet.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <ng-template #formModal>
      <form [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="modal-header">
          <h2 class="modal-title">{{ editingId() ? 'Edit academic year' : 'New academic year' }}</h2>
          <button type="button" class="btn-close" aria-label="Close" (click)="modalRef?.dismiss()"></button>
        </div>
        <div class="modal-body">
          <label for="yearName" class="form-label">Year</label>
          <input id="yearName" formControlName="yearName" class="form-control" placeholder="2020-2021" />
          <app-form-errors [control]="form.controls.yearName" />
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-quiet" (click)="modalRef?.dismiss()">Cancel</button>
          <button type="submit" class="btn btn-primary">{{ editingId() ? 'Update' : 'Create' }}</button>
        </div>
      </form>
    </ng-template>
  `,
})
export class AcademicYearsPageComponent {
  readonly store = inject(AcademicYearsStore);
  private readonly modal = inject(NgbModal);
  private readonly notify = inject(NotifyService);
  private readonly formModal = viewChild.required<TemplateRef<unknown>>('formModal');

  readonly editingId = signal<number | undefined>(undefined);
  readonly form = inject(FormBuilder).nonNullable.group({ yearName: ['', Validators.required] });
  modalRef?: NgbModalRef;

  constructor() {
    void this.store.load();
  }

  open(year?: AcademicYear): void {
    this.editingId.set(year?.id);
    this.form.reset({ yearName: year?.yearName ?? '' });
    this.modalRef = this.modal.open(this.formModal(), { centered: true });
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    try {
      await this.store.save(this.form.getRawValue(), this.editingId());
      this.modalRef?.close();
      this.notify.success('Saved successfully');
    } catch (err) {
      applyServerErrors(this.form, err);
    }
  }

  async remove(id: number): Promise<void> {
    if (!(await this.notify.confirm())) return;
    await this.store.remove(id);
  }
}
