import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProblemDetails } from '../../../core/models/problem-details';
import { CartApi } from '../data-access/cart.api';
import { CartStore } from '../data-access/cart.store';
import { CheckoutResult } from '../data-access/cart.models';

/**
 * Legacy checkout/success. Stripe redirects here with ?session_id=...; the API verifies the
 * payment with Stripe before enrolling (the legacy page enrolled without any check).
 */
@Component({
  selector: 'app-checkout-success-page',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="bf-page bf-page-narrow">
      <div class="bf-result">
        @if (result(); as r) {
          <span class="bf-result-icon bf-result-ok"><i class="fa-solid fa-check" aria-hidden="true"></i></span>
          <h1>Payment successful</h1>
          <p>Thank you for your purchase. Your courses are ready in your dashboard.</p>
          <dl class="bf-summary-list">
            <dt>Order date</dt><dd>{{ r.orderDate | date: 'MMMM d, yyyy' }}</dd>
            <dt>Order total</dt><dd>{{ r.total | currency }}</dd>
          </dl>
          <div class="bf-page-actions justify-content-center">
            <a routerLink="/student/courses" class="btn btn-primary">Go to my courses</a>
            <a routerLink="/" class="btn btn-secondary">Continue Shopping</a>
          </div>
        } @else if (error()) {
          <span class="bf-result-icon bf-result-bad"><i class="fa-solid fa-xmark" aria-hidden="true"></i></span>
          <h1>Payment not confirmed</h1>
          <p>{{ error() }}</p>
          <a routerLink="/cart" class="btn btn-primary">Return to Cart</a>
        } @else {
          <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Confirming payment...</span></div>
          <p>Confirming your payment...</p>
        }
      </div>
    </div>
  `,
})
export class CheckoutSuccessPageComponent implements OnInit {
  private readonly api = inject(CartApi);
  private readonly store = inject(CartStore);

  /** ?session_id= from Stripe */
  readonly session_id = input<string>();
  readonly result = signal<CheckoutResult | null>(null);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const sessionId = this.session_id();
    if (!sessionId) {
      this.error.set('Missing payment session.');
      return;
    }
    this.api.confirm(sessionId).subscribe({
      next: (r) => {
        this.result.set(r);
        this.store.refreshSummary();
      },
      error: (err: unknown) =>
        this.error.set(err instanceof HttpErrorResponse ? ((err.error as ProblemDetails)?.detail ?? 'Payment could not be confirmed.') : 'Payment could not be confirmed.'),
    });
  }
}
