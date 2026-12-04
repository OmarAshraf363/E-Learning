import { Component, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { PagedResult } from '../../../core/models/paged-result';
import { NotifyService } from '../../../core/ui/notify.service';
import { openFormModal } from '../../../shared/components/form-modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { InstructorApi } from '../data-access/instructor.api';
import { InstructorCourseRow } from '../data-access/instructor.models';

/**
 * Legacy Instructor/InstructorCourse/Index (paged). "View" opens the curriculum manager,
 * "Add-Process" adds a curriculum section (legacy UpsertCourseCurriculum modal).
 */
@Component({
  selector: 'app-instructor-courses-page',
  imports: [RouterLink, PaginationComponent],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>Courses</h1>
        <p>Edit a course, manage its curriculum or add a new section.</p>
      </div>
      <a routerLink="/instructor/courses/new" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New Course</a>
    </header>
    @if (result(); as r) {
      @if (r.items.length) {
        <div class="bf-table-wrap">
          <table class="table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Course Name</th><th scope="col" class="bf-num">Students Enrolled</th>
                <th scope="col">Curriculum</th><th scope="col" class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (course of r.items; track course.id) {
                <tr>
                  <td class="fw-semibold">{{ course.name }}</td>
                  <td class="bf-num">{{ course.studentsEnrolled }}</td>
                  <td><a [routerLink]="['/instructor/courses', course.id, 'curriculum']" class="btn btn-sm btn-quiet">View</a></td>
                  <td>
                    <div class="bf-actions">
                      <button type="button" class="btn btn-sm btn-quiet" (click)="addSection(course.id)" title="Add a curriculum section">
                        <i class="fa-solid fa-plus" aria-hidden="true"></i> Add-Process
                      </button>
                      <a [routerLink]="['/instructor/courses', course.id]" class="btn btn-sm btn-quiet">Edit</a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="r.page" [totalPages]="r.totalPages" (pageChange)="goTo($event)" />
      } @else {
        <div class="bf-empty">
          <span class="bf-empty-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span>
          <h3>You have no courses.</h3>
          <p>Create your first course, then add sections, videos and quizzes to it.</p>
          <a routerLink="/instructor/courses/new" class="btn btn-primary">New Course</a>
        </div>
      }
    }
  `,
})
export class CoursesPageComponent {
  private readonly api = inject(InstructorApi);
  private readonly modal = inject(NgbModal);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);

  readonly page = input<string>();
  readonly result = signal<PagedResult<InstructorCourseRow> | null>(null);

  constructor() {
    effect(() => this.api.courses(this.page() ? +this.page()! : 1).subscribe((r) => this.result.set(r)));
  }

  goTo(page: number): void {
    void this.router.navigate([], { queryParams: { page } });
  }

  async addSection(courseId: number): Promise<void> {
    const saved = await openFormModal<{ title: string; content: string }>(this.modal, {
      title: 'Add New Curriculum',
      fields: [
        { name: 'title', label: 'Title', required: true, placeholder: 'Enter curriculum title' },
        { name: 'content', label: 'Content', type: 'textarea', required: true, placeholder: 'Enter curriculum content' },
      ],
      submit: (v) => firstValueFrom(this.api.addSection(courseId, v)),
    });
    if (saved) this.notify.success('Curriculum added');
  }
}
