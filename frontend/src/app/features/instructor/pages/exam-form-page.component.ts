import { Component, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { NotifyService } from '../../../core/ui/notify.service';
import { FormErrorsComponent } from '../../../shared/components/form-errors.component';
import { applyServerErrors } from '../../../shared/forms.util';
import { InstructorApi } from '../data-access/instructor.api';

/** Legacy Instructor/Exam/Upsert. Routes: exams/new and exams/:id */
@Component({
  selector: 'app-exam-form-page',
  imports: [ReactiveFormsModule, RouterLink, FormErrorsComponent],
  template: `
    <header class="bf-page-head">
      <div>
        <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/instructor/exams">My Exams</a></nav>
        <h1>{{ id() ? 'Edit ' + title() + ' Exam' : 'Create New Exam' }}</h1>
      </div>
    </header>
    <form class="bf-panel bf-form bf-form-panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <div class="bf-form-grid">
        <div class="bf-span-all">
          <label for="title" class="form-label">Title</label>
          <input id="title" formControlName="title" class="form-control" />
          <app-form-errors [control]="form.controls.title" />
        </div>
        <div>
          <label for="examDate" class="form-label">Exam date</label>
          <input id="examDate" type="datetime-local" formControlName="examDate" class="form-control" />
          <app-form-errors [control]="form.controls.examDate" />
        </div>
        <div>
          <label for="courseId" class="form-label">Course</label>
          <select id="courseId" formControlName="courseId" class="form-select">
            <option [ngValue]="null">Select Course</option>
            @for (course of courses(); track course.id) { <option [ngValue]="course.id">{{ course.name }}</option> }
          </select>
          <app-form-errors [control]="form.controls.courseId" />
        </div>
      </div>
      <div class="bf-form-actions">
        <a routerLink="/instructor/exams" class="btn btn-quiet">Cancel</a>
        <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ id() ? 'Save Changes' : 'Create' }}</button>
      </div>
    </form>
  `,
})
export class ExamFormPageComponent implements OnInit {
  private readonly api = inject(InstructorApi);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);

  readonly id = input<string>();
  readonly courses = toSignal(this.api.courseLookup(), { initialValue: [] });
  readonly title = signal('');
  readonly saving = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', Validators.required],
    examDate: ['', Validators.required],
    courseId: new FormControl<number | null>(null, Validators.required),
  });

  ngOnInit(): void {
    const id = this.id();
    if (id) {
      this.api.exam(+id).subscribe((e) => {
        this.title.set(e.title);
        this.form.patchValue({ ...e, examDate: e.examDate.slice(0, 16) });
      });
    }
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const body = { title: v.title, examDate: v.examDate, courseId: v.courseId! };
    try {
      await firstValueFrom(this.id() ? this.api.updateExam(+this.id()!, body) : this.api.createExam(body));
      this.notify.success('Exam saved');
      void this.router.navigateByUrl('/instructor/exams');
    } catch (err) {
      applyServerErrors(this.form, err);
    } finally {
      this.saving.set(false);
    }
  }
}
