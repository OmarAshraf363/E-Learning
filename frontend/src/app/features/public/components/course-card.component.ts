import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { CourseCartButtonComponent } from '../../cart/components/course-cart-button.component';
import { CartStore } from '../../cart/data-access/cart.store';
import { CourseCard } from '../data-access/catalog.models';

/**
 * Course card (design system "course card"): cover, title, instructor, rating, then price and the
 * cart button ("Add to Cart", "Go to Cart" or "Open course") in the footer.
 * Hovering shows a preview with the description and objectives (legacy ".modal-test" popover);
 * it opens on the left when the card is close to the end of the window.
 */
@Component({
  selector: 'app-course-card',
  imports: [RouterLink, CurrencyPipe, DecimalPipe, FileUrlPipe, StarRatingComponent, CourseCartButtonComponent],
  template: `
    <article class="bf-card bf-course-card one-course" (mouseenter)="open()" (mouseleave)="hovered.set(false)">
      <a class="bf-cover" [routerLink]="['/courses', course().id]" tabindex="-1" aria-hidden="true">
        @if (course().image && !imageFailed()) {
          <img [src]="course().image | fileUrl" alt="" loading="lazy" (error)="imageFailed.set(true)" />
        } @else {
          <span>{{ course().title }}</span>
        }
      </a>
      <div class="bf-card-body">
        <a class="course-title bf-card-link" [routerLink]="['/courses', course().id]">
          <h5 class="bf-card-title">{{ course().title }}</h5>
        </a>
        @if (course().instructorName) {
          <p class="bf-card-meta">{{ course().instructorName }}</p>
        }
        @if (course().rate) {
          <span class="bf-rating">
            <app-star-rating [rate]="course().rate" />
            <span class="bf-rating-num">{{ course().rate | number: '1.1-1' }}</span>
          </span>
        } @else {
          <span class="bf-card-meta">No reviews yet</span>
        }
        @if (cart.isEnrolled(course().id)) {
          <span class="bf-badge bf-badge-success align-self-start"><i class="fa-solid fa-check" aria-hidden="true"></i> Enrolled</span>
        }
      </div>
      <div class="bf-card-foot">
        <strong class="bf-price">{{ course().price ?? 0 | currency }}</strong>
        <app-course-cart-button [courseId]="course().id" cssClass="btn btn-sm btn-quiet" />
      </div>

      <div class="bf-preview modal-test" [class.modal-left]="openLeft()" [class.modal-right]="!openLeft()"
           [style.display]="hovered() ? 'block' : 'none'" aria-hidden="true">
        <h3 class="bf-preview-title">{{ course().title }}</h3>
        @if (course().instructorName) { <p class="bf-card-meta">by {{ course().instructorName }}</p> }
        <div class="bf-preview-meta">
          <span><i class="fa-solid fa-circle-play" aria-hidden="true"></i> {{ course().videosCount }} videos</span>
          <span><i class="fa-solid fa-users" aria-hidden="true"></i> {{ course().numOfEnrolments }} enrolled</span>
        </div>
        @if (course().description) { <p class="bf-preview-text">{{ course().description }}</p> }
        @if (course().learningObjectives.length) {
          <ul class="bf-checklist">
            @for (objective of course().learningObjectives.slice(0, 4); track $index) {
              <li><i class="fa-solid fa-check" aria-hidden="true"></i>{{ objective }}</li>
            }
          </ul>
        }
      </div>
    </article>
  `,
})
export class CourseCardComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly cart = inject(CartStore);

  readonly course = input.required<CourseCard>();

  readonly hovered = signal(false);
  readonly openLeft = signal(false);
  /** A missing cover file falls back to the title on a tinted cover. */
  readonly imageFailed = signal(false);

  open(): void {
    if (!window.matchMedia('(hover: hover) and (min-width: 992px)').matches) return;
    const card = (this.host.nativeElement as HTMLElement).querySelector('.one-course');
    const rect = card?.getBoundingClientRect();
    this.openLeft.set(!!rect && window.innerWidth - rect.right < 380);
    this.hovered.set(true);
  }
}
