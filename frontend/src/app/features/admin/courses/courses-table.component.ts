import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminCourseRow } from './course.models';

/**
 * Courses table with search + "New Course" (legacy Course/Index and Department/Courses).
 * Presentational: data in via inputs, delete out via (remove).
 */
@Component({
  selector: 'app-courses-table',
  imports: [RouterLink],
  template: `
    <header class="bf-page-head">
      <div>
        @if (title()) { <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/admin/departments">Departments</a></nav> }
        <h1>{{ title() ? title() + ' courses' : 'Courses' }}</h1>
        <p>{{ courses().length }} {{ courses().length === 1 ? 'course' : 'courses' }}</p>
      </div>
      <a routerLink="/admin/courses/new" [queryParams]="newQuery()" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New Course</a>
    </header>

    <div class="bf-toolbar">
      <label class="bf-search-field">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input type="search" class="form-control" placeholder="Search courses" aria-label="Search courses" (input)="search.set($any($event.target).value)" />
      </label>
    </div>

    <div class="bf-table-wrap">
      <table class="table align-middle mb-0">
        <thead>
          <tr><th scope="col" class="bf-num">ID</th><th scope="col">Course</th><th scope="col">Department</th><th scope="col">Instructor</th><th scope="col" class="text-end">Actions</th></tr>
        </thead>
        <tbody>
          @for (course of rows(); track course.id) {
            <tr>
              <td class="bf-num bf-muted">{{ course.id }}</td>
              <td class="fw-semibold">{{ course.name }}</td>
              <td>{{ course.departmentName }}</td>
              <td>{{ course.instructorName }}</td>
              <td>
                <div class="bf-actions">
                  <a [routerLink]="['/admin/courses', course.id, 'details']" class="btn btn-sm btn-quiet">Details</a>
                  <a [routerLink]="['/admin/courses', course.id]" class="btn btn-sm btn-quiet">Edit</a>
                  <button type="button" class="btn btn-sm btn-quiet text-danger" (click)="remove.emit(course.id)">Delete</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="5" class="text-center bf-muted py-4">No courses found.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class CoursesTableComponent {
  readonly courses = input.required<AdminCourseRow[]>();
  readonly title = input<string | null>(null);
  /** Query params of the "New Course" link, e.g. { deptId: 1 }. */
  readonly newQuery = input<Record<string, number> | null>(null);
  readonly remove = output<number>();

  readonly search = signal('');
  readonly rows = computed(() => {
    const term = this.search().toLowerCase();
    return this.courses().filter((c) => c.name.toLowerCase().includes(term));
  });
}
