import { CurrencyPipe, DatePipe, SlicePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../../core/auth/auth.service';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { QuickAccessModalComponent } from '../components/quick-access-modal.component';
import { StudentApi } from '../data-access/student.api';

/**
 * Student dashboard (Key Screens "StudentDashboard" artboard): greeting, my courses with progress,
 * latest feedback; on the side the upcoming classes, recommendations, posts and communities.
 */
@Component({
  selector: 'app-student-dashboard-page',
  imports: [RouterLink, DatePipe, CurrencyPipe, SlicePipe, FileUrlPipe, StarRatingComponent],
  templateUrl: './dashboard-page.component.html',
})
export class DashboardPageComponent {
  private readonly modal = inject(NgbModal);
  private readonly api = inject(StudentApi);
  private readonly auth = inject(AuthService);

  readonly data = toSignal(this.api.dashboard());
  private readonly myCourses = toSignal(this.api.myCourses(), { initialValue: [] });

  readonly today = new Date();
  readonly firstName = computed(() => this.auth.user()?.fullName?.split(' ')[0] ?? '');
  readonly greeting = computed(() => {
    const hour = this.today.getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  });

  /** Progress per course id (from "my courses"). */
  readonly progress = computed(() => Object.fromEntries(this.myCourses().map((c) => [c.id, c.progressPercentage])) as Record<number, number>);

  /** The unfinished course with the most progress, else the first course. */
  readonly continueCourse = computed(() => {
    const open = this.myCourses().filter((c) => c.progressPercentage < 100);
    return open.sort((a, b) => b.progressPercentage - a.progressPercentage)[0] ?? this.myCourses()[0] ?? null;
  });

  /** "Upcoming" when the course has not started yet. */
  status(startDate: string | null): { text: string; css: string } {
    return startDate && new Date(startDate) > new Date()
      ? { text: 'Upcoming', css: 'bf-badge bf-badge-late' }
      : { text: 'In progress', css: 'bf-badge bf-badge-success' };
  }

  quickAccess(courseId: number): void {
    const ref = this.modal.open(QuickAccessModalComponent, { centered: true, size: 'lg', scrollable: true });
    (ref.componentInstance as QuickAccessModalComponent).courseId = courseId;
  }
}
