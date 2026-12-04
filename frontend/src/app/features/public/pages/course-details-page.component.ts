import { CurrencyPipe, DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { CourseCartButtonComponent } from '../../cart/components/course-cart-button.component';
import { CatalogApi } from '../data-access/catalog.api';
import { CourseDetails } from '../data-access/catalog.models';

/**
 * Course details (Key Screens "CourseDetails" artboard): hero, buy card with the demo video,
 * objectives, instructor, reviews with the star filter (?starFilter=), topics, related courses
 * and more by the instructor.
 * (The legacy sort dropdown / "helpful" / "load more" called functions that did not exist.)
 */
@Component({
  selector: 'app-course-details-page',
  imports: [RouterLink, CurrencyPipe, DatePipe, DecimalPipe, NgTemplateOutlet, FileUrlPipe, StarRatingComponent, CourseCartButtonComponent],
  templateUrl: './course-details-page.component.html',
})
export class CourseDetailsPageComponent {
  private readonly api = inject(CatalogApi);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly starFilter = input<string>();

  readonly course = signal<CourseDetails | null>(null);
  readonly stars = [5, 4, 3, 2, 1];

  readonly breakdown = computed(() => {
    const summary = this.course()?.reviewSummary;
    if (!summary) return [];
    const total = summary.totalReviews || 1; // legacy: prevent divide-by-zero
    return this.stars.map((s) => {
      const count = summary.countByStars[s] ?? 0;
      return { stars: s, percentage: Math.floor((count / total) * 100) };
    });
  });

  constructor() {
    effect(() => {
      const star = this.starFilter() ? +this.starFilter()! : null;
      this.api.courseDetails(+this.id(), star).subscribe((c) => this.course.set(c));
    });
  }

  filterReviews(star: number | null): void {
    void this.router.navigate([], { queryParams: { starFilter: star }, replaceUrl: true });
  }

  selectedStar(): number | null {
    return this.starFilter() ? +this.starFilter()! : null;
  }
}
