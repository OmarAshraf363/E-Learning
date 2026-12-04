import { Component, input } from '@angular/core';
import { CourseCard } from '../data-access/catalog.models';
import { CourseCardComponent } from './course-card.component';

/** A responsive grid of course cards, with an empty state when there is nothing to show. */
@Component({
  selector: 'app-course-grid',
  imports: [CourseCardComponent],
  template: `
    @if (courses().length) {
      <div class="bf-cards top-courses">
        @for (course of courses(); track course.id) {
          <app-course-card [course]="course" />
        }
      </div>
    } @else if (emptyText()) {
      <div class="bf-empty">
        <span class="bf-empty-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span>
        <h3>{{ emptyText() }}</h3>
      </div>
    }
  `,
})
export class CourseGridComponent {
  readonly courses = input.required<CourseCard[]>();
  readonly emptyText = input<string | null>(null);
}
