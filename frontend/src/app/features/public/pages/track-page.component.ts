import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { CourseGridComponent } from '../components/course-grid.component';
import { CatalogApi } from '../data-access/catalog.api';
import { PublicTrack } from '../data-access/catalog.models';

/** A learning track: overview, the student's progress and missing courses, then all its courses. */
@Component({
  selector: 'app-track-page',
  imports: [FileUrlPipe, CourseGridComponent],
  template: `
    @if (track(); as t) {
      <section class="bf-hero bf-on-deep">
        <div class="bf-hero-inner bf-track-hero">
          <div class="bf-hero-copy">
            <span class="bf-breadcrumb">Learning track</span>
            <h1 class="bf-display">{{ t.title }}</h1>
            <p class="bf-hero-lead">{{ t.description }}</p>
            <div class="bf-hero-stats">
              <span><strong>{{ t.numOfCourses }}</strong> {{ t.numOfCourses === 1 ? 'course' : 'courses' }}</span>
              <span><strong>{{ t.numOfEnrollments }}</strong> {{ t.numOfEnrollments === 1 ? 'student' : 'students' }}</span>
            </div>
          </div>
          @if (t.cover) {
            <img class="bf-track-cover" [src]="t.cover | fileUrl" alt="" />
          }
        </div>
      </section>

      <div class="bf-page">
        @if (t.coursesStudentDoesNotHave.length) {
          <section class="bf-section" aria-labelledby="track-missing">
            <div class="bf-section-head"><h2 id="track-missing">Enroll in these courses to complete the track</h2></div>
            <div class="bf-progress bf-measure">
              <div class="bf-progress-head"><span>Your progress</span><strong>{{ progress() }}%</strong></div>
              <div class="bf-track" role="progressbar" [attr.aria-valuenow]="progress()" aria-valuemin="0" aria-valuemax="100"
                   aria-label="Track progress"><div class="bf-fill" [style.width.%]="progress()"></div></div>
            </div>
            <app-course-grid [courses]="t.coursesStudentDoesNotHave" />
          </section>
        }

        <section class="bf-section" aria-labelledby="track-courses">
          <div class="bf-section-head"><h2 id="track-courses">Track courses</h2></div>
          <app-course-grid [courses]="t.courses" emptyText="This track has no courses yet." />
        </section>
      </div>
    }
  `,
})
export class TrackPageComponent {
  private readonly api = inject(CatalogApi);
  readonly id = input.required<string>();
  readonly track = signal<PublicTrack | null>(null);

  readonly progress = computed(() => {
    const t = this.track();
    return !t || t.numOfCourses === 0 ? 0 : Math.round((t.numOfCoursesStudentHas * 100) / t.numOfCourses);
  });

  constructor() {
    effect(() => this.api.track(+this.id()).subscribe((t) => this.track.set(t)));
  }
}
