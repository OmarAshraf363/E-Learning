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
    <div class="container mt-4">
      <div class="d-flex justify-content-between align-items-center">
        <div>
          <h1 class="display-4">My Exams</h1>
          <p class="lead">Here is a list of exams that you have created.</p>
        </div>
        <a routerLink="/instructor/exams/new" class="btn btn-dark"><i class="fas fa-plus"></i> New Exam</a>
      </div>
      @if (exams().length) {
        <table class="table table-hover table-bordered">
          <thead class="thead-dark"><tr><th>Exam Title</th><th>Course</th><th>Exam Date</th><th>Total Questions</th><th>Actions</th></tr></thead>
          <tbody>
            @for (exam of exams(); track exam.id) {
              <tr>
                <td>{{ exam.title }}</td>
                <td>{{ exam.courseName }}</td>
                <td>{{ exam.examDate | date: 'dd MMM yyyy' }}</td>
                <td>{{ exam.totalQuestions }}</td>
                <td class="d-flex gap-1">
                  <a [routerLink]="['/instructor/exams', exam.id, 'questions']" class="btn btn-info btn-sm"><i class="fas fa-eye"></i> View</a>
                  <a [routerLink]="['/instructor/exams', exam.id]" class="btn btn-warning btn-sm"><i class="fas fa-edit"></i> Edit</a>
                  <button type="button" class="btn btn-success btn-sm" (click)="openResults(exam)"><i class="fas fa-chart-bar"></i> Results</button>
                  <button type="button" class="btn btn-danger btn-sm" (click)="remove(exam.id)"><i class="fas fa-trash"></i> Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <div class="alert alert-info">No exams found. <a routerLink="/instructor/exams/new" class="alert-link">Create a new exam</a>.</div>
      }
    </div>

    <ng-template #resultsModal let-modal>
      <div class="modal-header">
        <h5 class="modal-title">Results: {{ resultsTitle() }}</h5>
        <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <table class="table table-bordered table-striped align-middle" id="exam-results">
          <thead class="table-dark"><tr><th>Student</th><th>Email</th><th>Score</th><th>Submitted</th></tr></thead>
          <tbody>
            @for (r of results(); track $index) {
              <tr><td>{{ r.studentName ?? '—' }}</td><td>{{ r.studentEmail }}</td><td>{{ r.score }}%</td><td>{{ r.submittedAt | date: 'yyyy-MM-dd HH:mm' }}</td></tr>
            } @empty {
              <tr><td colspan="4">No student took this exam yet.</td></tr>
            }
          </tbody>
        </table>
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
