import { CurrencyPipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FileUrlPipe } from '../../../../shared/pipes/file-url.pipe';
import { TrackDetails } from '../track.models';
import { TracksApi } from '../tracks.api';

/** Legacy Track/Details (admin branch of Views/Shared/Details.cshtml). Route: tracks/:id */
@Component({
  selector: 'app-track-details-page',
  imports: [RouterLink, FileUrlPipe, CurrencyPipe],
  template: `
    @if (track(); as t) {
      <header class="bf-page-head">
        <div>
          <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/admin/tracks">Tracks</a></nav>
          <h1>{{ t.name }}</h1>
          @if (t.description) { <p class="bf-measure">{{ t.description }}</p> }
        </div>
        <a routerLink="/admin/courses/new" [queryParams]="{ trackId: t.id }" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> New Course</a>
      </header>

      <section class="bf-section" aria-labelledby="tc-title">
        <div class="bf-section-head"><h2 id="tc-title">Courses in this track ({{ t.courses.length }})</h2></div>
        <div class="bf-cards">
          @for (course of t.courses; track course.id) {
            <article class="bf-card">
              <a class="bf-cover" [routerLink]="['/courses', course.id]" tabindex="-1" aria-hidden="true">
                @if (course.cover) { <img [src]="course.cover | fileUrl" alt="" loading="lazy" /> } @else { <span>{{ course.name }}</span> }
              </a>
              <div class="bf-card-body">
                <dl class="bf-details">
                  <dt>Name</dt><dd class="fw-semibold">{{ course.name }}</dd>
                  <dt>Instructor</dt><dd>{{ course.instructorName }}</dd>
                  <dt>Price</dt><dd>{{ course.price | currency }}</dd>
                </dl>
                @if (course.description) { <p class="bf-card-meta bf-clamp-3 mt-2">{{ course.description }}</p> }
              </div>
            </article>
          } @empty {
            <div class="bf-empty"><h3>No courses in this track yet</h3></div>
          }
        </div>
      </section>
    }
  `,
})
export class TrackDetailsPageComponent {
  private readonly api = inject(TracksApi);
  readonly id = input.required<string>();
  readonly track = signal<TrackDetails | null>(null);

  constructor() {
    effect(() => this.api.details(+this.id()).subscribe((t) => this.track.set(t)));
  }
}
