import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { FormErrorsComponent } from '../../../shared/components/form-errors.component';
import { applyServerErrors } from '../../../shared/forms.util';
import { StudentApi } from '../data-access/student.api';
import { CourseFeedback } from '../data-access/student.models';

/**
 * Legacy Student/DashBoard/UpsertFeedback modal: star rating + review.
 * Set courseId (course feedback) or curriculumId (section feedback); set feedback to edit.
 */
@Component({
  selector: 'app-feedback-modal',
  imports: [ReactiveFormsModule, FormErrorsComponent],
  template: `
    <div class="modal-header">
      <h2 class="modal-title">{{ feedback ? 'Edit feedback' : 'Your feedback' }}</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      <form class="bf-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <fieldset>
          <legend class="form-label">Rating</legend>
          <div class="bf-star-input">
            @for (star of [5, 4, 3, 2, 1]; track star) {
              <input type="radio" class="visually-hidden" [id]="'star-' + star" name="rating" [value]="star" formControlName="rating" />
              <label [for]="'star-' + star" [title]="star + (star === 1 ? ' star' : ' stars')">
                <i class="fa-solid fa-star" aria-hidden="true"></i><span class="visually-hidden">{{ star }} {{ star === 1 ? 'star' : 'stars' }}</span>
              </label>
            }
          </div>
        </fieldset>
        <div>
          <label for="content" class="form-label">Review</label>
          <textarea id="content" formControlName="content" class="form-control" rows="4" placeholder="What did you like, and what could be better?"></textarea>
          <app-form-errors [control]="form.controls.content" />
        </div>
        @for (message of generalErrors(); track message) { <div class="alert alert-danger m-0" role="alert">{{ message }}</div> }
        <button type="submit" class="btn btn-primary" [disabled]="saving()">Submit</button>
      </form>
    </div>
  `,
})
export class FeedbackModalComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  private readonly api = inject(StudentApi);

  courseId: number | null = null;
  curriculumId: number | null = null;
  feedback?: CourseFeedback;

  readonly saving = signal(false);
  readonly generalErrors = signal<string[]>([]);
  readonly form = inject(FormBuilder).group({
    rating: [null as number | null],
    content: ['', Validators.required],
  });

  ngOnInit(): void {
    if (this.feedback) this.form.patchValue({ rating: this.feedback.rating, content: this.feedback.content });
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const body = { courseId: this.courseId, courseCurriculumId: this.curriculumId, rating: v.rating ? +v.rating : null, content: v.content! };
    try {
      await firstValueFrom<unknown>(this.feedback ? this.api.updateFeedback(this.feedback.id, body) : this.api.addFeedback(body));
      this.modal.close(true);
    } catch (err) {
      this.generalErrors.set(applyServerErrors(this.form, err));
    } finally {
      this.saving.set(false);
    }
  }
}
