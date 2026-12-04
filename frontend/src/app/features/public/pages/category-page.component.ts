import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourseGridComponent } from '../components/course-grid.component';
import { CatalogApi } from '../data-access/catalog.api';
import { Category } from '../data-access/catalog.models';

/** One department: its courses and popular topics (keywords). */
@Component({
  selector: 'app-category-page',
  imports: [RouterLink, CourseGridComponent],
  template: `
    @if (category(); as c) {
      <div class="bf-page">
        <header class="bf-page-head">
          <div>
            <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/category">Departments</a></nav>
            <h1>{{ c.name }}</h1>
            @if (c.description) { <p class="bf-measure">{{ c.description }}</p> }
          </div>
          <span class="bf-badge bf-badge-brand">{{ c.courses.length }} {{ c.courses.length === 1 ? 'course' : 'courses' }}</span>
        </header>

        <section id="courses" class="bf-section" aria-labelledby="dept-courses">
          <div class="bf-section-head"><h2 id="dept-courses">Top courses for you in {{ c.name }}</h2></div>
          <app-course-grid [courses]="c.courses" emptyText="No courses in this department yet." />
        </section>

        @if (c.keyWords.length) {
          <section class="bf-section" aria-labelledby="dept-topics">
            <div class="bf-section-head"><h2 id="dept-topics">Popular topics</h2></div>
            <div class="bf-chips">
              @for (topic of c.keyWords; track topic) {
                <a class="bf-chip" [routerLink]="['/topic', topic]">{{ topic }}</a>
              }
            </div>
          </section>
        }
      </div>
    }
  `,
})
export class CategoryPageComponent {
  private readonly api = inject(CatalogApi);
  readonly id = input.required<string>();
  readonly category = signal<Category | null>(null);

  constructor() {
    effect(() => this.api.category(+this.id()).subscribe((c) => this.category.set(c)));
  }
}
