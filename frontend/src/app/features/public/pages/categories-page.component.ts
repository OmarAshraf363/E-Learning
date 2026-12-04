import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { CatalogApi } from '../data-access/catalog.api';

/** All departments (legacy Customer/Home/Category without an id). */
@Component({
  selector: 'app-categories-page',
  imports: [RouterLink, FileUrlPipe],
  template: `
    <div class="bf-page">
      <header class="bf-page-head">
        <div>
          <h1>Departments</h1>
          <p>Browse the courses each FCAI department teaches.</p>
        </div>
      </header>
      <div class="bf-cards departmentsList">
        @for (dept of categories(); track dept.id) {
          <article class="bf-card oneDepart">
            <div class="bf-cover">
              @if (dept.cover) { <img [src]="dept.cover | fileUrl" alt="" loading="lazy" /> } @else { <span>{{ dept.name }}</span> }
            </div>
            <div class="bf-card-body">
              <h2 class="bf-card-title">{{ dept.name }}</h2>
              <p class="bf-card-meta bf-clamp-3">{{ dept.description }}</p>
            </div>
            <div class="bf-card-foot">
              <a [routerLink]="['/category', dept.id]" class="btn btn-sm btn-quiet ms-auto">Explore courses</a>
            </div>
          </article>
        }
      </div>
    </div>
  `,
})
export class CategoriesPageComponent {
  readonly categories = toSignal(inject(CatalogApi).categories(), { initialValue: [] });
}
