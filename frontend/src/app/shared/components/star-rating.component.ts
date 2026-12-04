import { Component, computed, input } from '@angular/core';

/** Read-only 5-star rating; the stars are decoration, the label carries the value. */
@Component({
  selector: 'app-star-rating',
  template: `
    <span class="bf-stars" role="img" [attr.aria-label]="(rate() ?? 0) + ' out of 5 stars'">
      @for (filled of stars(); track $index) {
        <i [class]="filled ? 'fa-solid fa-star' : 'fa-regular fa-star'" aria-hidden="true"></i>
      }
    </span>
  `,
  styles: `:host { display: inline-flex; }`,
})
export class StarRatingComponent {
  readonly rate = input<number | null>(0);
  readonly stars = computed(() => Array.from({ length: 5 }, (_, i) => i < Math.round(this.rate() ?? 0)));
}
