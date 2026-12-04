import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Legacy checkout/cancel. */
@Component({
  selector: 'app-checkout-cancel-page',
  imports: [RouterLink],
  template: `
    <div class="bf-page bf-page-narrow">
      <div class="bf-result">
        <span class="bf-result-icon bf-result-bad"><i class="fa-solid fa-xmark" aria-hidden="true"></i></span>
        <h1>Payment Canceled</h1>
        <p>Your payment was not completed and you were not charged. Your courses are still in your cart.</p>
        <div class="bf-page-actions justify-content-center">
          <a routerLink="/cart" class="btn btn-primary">Return to Cart</a>
          <a routerLink="/" class="btn btn-secondary">Continue Browsing</a>
        </div>
      </div>
    </div>
  `,
})
export class CheckoutCancelPageComponent {}
