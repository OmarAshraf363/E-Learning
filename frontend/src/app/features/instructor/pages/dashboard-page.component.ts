import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { InstructorApi } from '../data-access/instructor.api';

/** Legacy Instructor/Instructor/Dashboard. */
@Component({
  selector: 'app-instructor-dashboard-page',
  imports: [RouterLink],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>Instructor Dashboard</h1>
        <p>Your courses, exams and students at a glance.</p>
      </div>
      <a routerLink="/instructor/courses/new" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New Course</a>
    </header>
    @if (data(); as d) {
      <div class="bf-stats">
        <a class="bf-stat bf-stat-link" routerLink="/instructor/courses">
          <span class="bf-stat-label">Total Courses</span><span class="bf-stat-value card-title">{{ d.totalCourses }}</span>
          <span class="bf-muted small">Courses you are currently teaching.</span>
        </a>
        <a class="bf-stat bf-stat-link" routerLink="/instructor/exams">
          <span class="bf-stat-label">Total Exams</span><span class="bf-stat-value card-title">{{ d.totalExams }}</span>
          <span class="bf-muted small">Exams created under your courses.</span>
        </a>
        <a class="bf-stat bf-stat-link" routerLink="/instructor/exams">
          <span class="bf-stat-label">Total Questions</span><span class="bf-stat-value card-title">{{ d.totalQuestions }}</span>
          <span class="bf-muted small">Questions across all your exams.</span>
        </a>
        <a class="bf-stat bf-stat-link" routerLink="/instructor/students">
          <span class="bf-stat-label">Total Students Enrolled</span><span class="bf-stat-value card-title">{{ d.totalStudents }}</span>
          <span class="bf-muted small">Students enrolled in your courses.</span>
        </a>
      </div>
    }
  `,
})
export class DashboardPageComponent {
  readonly data = toSignal(inject(InstructorApi).dashboard());
}
