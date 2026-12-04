import { DatePipe } from '@angular/common';
import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { NotifyService } from '../../../core/ui/notify.service';
import { InstructorApi } from '../data-access/instructor.api';
import { ExamResultRow, ExamRow } from '../data-access/instructor.models';

/** Legacy Instructor/Exam/Index. Second plan: "Results" lists the students' scores. */
@Component({
  selector: 'app-exams-page',
  imports: [RouterLink, DatePipe],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>My Exams</h1>
        <p>Quizzes and exams you created, with their questions and results.</p>
      </div>
      <a routerLink="/instructor/exams/new" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New Exam</a>
    </header>
    @if (exams().length) {
      <div class="bf-table-wrap">
        <table class="table align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Exam Title</th><th scope="col">Course</th><th scope="col">Exam Date</th>
              <th scope="col" class="bf-num">Questions</th><th scope="col" class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (exam of exams(); track exam.id) {
              <tr>
                <td class="fw-semibold">{{ exam.title }}</td>
                <td>{{ exam.courseName }}</td>
                <td class="bf-muted">{{ exam.examDate | date: 'dd MMM yyyy' }}</td>
                <td class="bf-num">{{ exam.totalQuestions }}</td>
                <td>
                  <div class="bf-actions">
                    <a [routerLink]="['/instructor/exams', exam.id, 'questions']" class="btn btn-sm btn-quiet">Questions</a>
                    <button type="button" class="btn btn-sm btn-quiet" (click)="openResults(exam)">Results</button>
                    <a [routerLink]="['/instructor/exams', exam.id]" class="btn btn-sm btn-quiet">Edit</a>
                    <button type="button" class="btn btn-sm btn-quiet text-danger" (click)="remove(exam.id)">Delete</button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="bf-empty">
        <span class="bf-empty-icon"><i class="fa-solid fa-clipboard-question" aria-hidden="true"></i></span>
        <h3>No exams yet</h3>
        <p>Create an exam, then add its questions.</p>
        <a routerLink="/instructor/exams/new" class="btn btn-primary">New Exam</a>
      </div>
    }

    <ng-template #resultsModal let-modal>
      <div class="modal-header">
        <h2 class="modal-title h5">Results: {{ resultsTitle() }}</h2>
        <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <div class="bf-table-wrap">
          <table class="table align-middle mb-0" id="exam-results">
            <thead><tr><th scope="col">Student</th><th scope="col">Email</th><th scope="col" class="bf-num">Score</th><th scope="col">Submitted</th></tr></thead>
            <tbody>
              @for (r of results(); track $index) {
                <tr>
                  <td class="fw-semibold">{{ r.studentName ?? '—' }}</td><td>{{ r.studentEmail }}</td>
                  <td class="bf-num">{{ r.score }}%</td><td class="bf-muted">{{ r.submittedAt | date: 'yyyy-MM-dd HH:mm' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="text-center bf-muted py-4">No student took this exam yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </ng-template>
  `,
})
export class ExamsPageComponent {
  private readonly api = inject(InstructorApi);
  private readonly notify = inject(NotifyService);
  private readonly modal = inject(NgbModal);
  private readonly resultsTpl = viewChild.required<TemplateRef<unknown>>('resultsModal');
  readonly exams = signal<ExamRow[]>([]);
  readonly results = signal<ExamResultRow[]>([]);
  readonly resultsTitle = signal('');

  openResults(exam: ExamRow): void {
    this.results.set([]);
    this.resultsTitle.set(exam.title);
    this.api.examResults(exam.id).subscribe((r) => this.results.set(r));
    this.modal.open(this.resultsTpl(), { size: 'lg', centered: true });
  }

  constructor() {
    this.load();
  }

  load(): void {
    this.api.exams().subscribe((e) => this.exams.set(e));
  }

  async remove(id: number): Promise<void> {
    if (!(await this.notify.confirm())) return;
    await firstValueFrom(this.api.deleteExam(id));
    this.load();
  }
}
