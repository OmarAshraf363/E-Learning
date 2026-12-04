import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminCourseDetails } from '../course.models';
import { CoursesApi } from '../courses.api';

/** Legacy Admin/Course/Details. Route: courses/:id/details */
@Component({
  selector: 'app-course-details-page',
  imports: [RouterLink],
  template: `
    @if (course(); as c) {
      <header class="bf-page-head">
        <div>
          <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/admin/courses">Courses</a></nav>
          <h1>{{ c.name }}</h1>
        </div>
        <a [routerLink]="['/admin/courses', c.id]" class="btn btn-secondary"><i class="fa-solid fa-pen" aria-hidden="true"></i> Edit</a>
      </header>
      <section class="bf-panel bf-form-panel">
        <dl class="bf-details">
          <dt>Course ID</dt><dd>{{ c.id }}</dd>
          <dt>Description</dt><dd>{{ c.description }}</dd>
          <dt>Credits</dt><dd>{{ c.credits }}</dd>
          <dt>Instructor</dt><dd>{{ c.instructorName }}</dd>
          <dt>Department</dt><dd>{{ c.departmentName }}</dd>
          <dt>Enrollments</dt><dd>{{ c.enrollmentsCount }}</dd>
        </dl>
      </section>
    }
  `,
})
export class CourseDetailsPageComponent {
  private readonly api = inject(CoursesApi);
  readonly id = input.required<string>();
  readonly course = signal<AdminCourseDetails | null>(null);

  constructor() {
    effect(() => this.api.details(+this.id()).subscribe((c) => this.course.set(c)));
  }
}
