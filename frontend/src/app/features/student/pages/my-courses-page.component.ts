import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { StudentApi } from '../data-access/student.api';

/** The student's courses with their progress; a card opens the course player. */
@Component({
  selector: 'app-my-courses-page',
  imports: [RouterLink, DecimalPipe, FileUrlPipe, StarRatingComponent],
  template: `
    <div class="bf-page">
      <header class="bf-page-head">
        <div>
          <h1>My courses</h1>
          <p>{{ courses().length }} {{ courses().length === 1 ? 'course' : 'courses' }}</p>
        </div>
        <a routerLink="/courses" class="btn btn-secondary">Explore more courses</a>
      </header>

      @if (courses().length) {
        <div class="bf-cards">
          @for (course of courses(); track course.id) {
            <a class="bf-card" [routerLink]="['/student/courses', course.id]">
              <div class="bf-cover">
                @if (course.cover) { <img [src]="course.cover | fileUrl" alt="" loading="lazy" /> } @else { <span>{{ course.name }}</span> }
              </div>
              <div class="bf-card-body">
                <h5 class="bf-card-title">{{ course.name }}</h5>
                @if (course.instructorName) { <p class="bf-card-meta">{{ course.instructorName }}</p> }
                @if (course.rate) {
                  <span class="bf-rating"><app-star-rating [rate]="course.rate" /><span class="bf-rating-num">{{ course.rate | number: '1.1-1' }}</span></span>
                }
              </div>
              <div class="bf-card-foot d-block">
                <div class="bf-progress">
                  <div class="bf-progress-head"><span>Progress</span><strong>{{ course.progressPercentage }}%</strong></div>
                  <div class="bf-track" role="progressbar" [attr.aria-label]="'Progress in ' + course.name"
                       [attr.aria-valuenow]="course.progressPercentage" aria-valuemin="0" aria-valuemax="100">
                    <div class="bf-fill" [style.width.%]="course.progressPercentage"></div>
                  </div>
                </div>
              </div>
            </a>
          }
        </div>
      } @else {
        <div class="bf-empty">
          <span class="bf-empty-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span>
          <h3>You are not enrolled in any course yet</h3>
          <p>Browse the catalog and add a course to your cart.</p>
          <a routerLink="/courses" class="btn btn-primary">Explore courses</a>
        </div>
      }
    </div>
  `,
})
export class MyCoursesPageComponent {
  readonly courses = toSignal(inject(StudentApi).myCourses(), { initialValue: [] });
}
