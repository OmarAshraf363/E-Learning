import { Component, effect, inject, input, signal } from '@angular/core';
import { CourseGridComponent } from '../components/course-grid.component';
import { CatalogApi } from '../data-access/catalog.api';
import { CourseCard } from '../data-access/catalog.models';

/** Legacy Customer/Home/TopicCourse?word=: courses whose keyword or name contains the word. */
@Component({
  selector: 'app-topic-page',
  imports: [CourseGridComponent],
  template: `
    <div class="bf-page">
      <header class="bf-page-head">
        <div>
          <span class="bf-page-kicker">Topic</span>
          <h1>Courses that have “{{ word() }}”</h1>
        </div>
      </header>
      <section id="courses" aria-label="Results">
        <app-course-grid [courses]="courses()" emptyText="No courses cover this topic yet." />
      </section>
    </div>
  `,
})
export class TopicPageComponent {
  private readonly api = inject(CatalogApi);
  readonly word = input.required<string>();
  readonly courses = signal<CourseCard[]>([]);

  constructor() {
    effect(() => this.api.topic(this.word()).subscribe((c) => this.courses.set(c)));
  }
}
