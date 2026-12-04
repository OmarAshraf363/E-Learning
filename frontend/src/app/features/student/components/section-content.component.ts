import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { ProblemDetails } from '../../../core/models/problem-details';
import { NotifyService } from '../../../core/ui/notify.service';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { StudentApi } from '../data-access/student.api';
import { PlayerAssignment, PlayerVideo, SectionContent } from '../data-access/student.models';
import { ExamModalComponent } from './exam-modal.component';
import { FeedbackModalComponent } from './feedback-modal.component';

/**
 * One curriculum section in the course player (legacy Student/DashBoard/GetContent):
 * videos (quiz pops up after 25% of a video when the section has one), resources,
 * assignment submission and section feedback.
 * Second plan:
 *  - a video watched to the end counts in the course progress (progressChanged);
 *  - the quiz is graded and can be retaken any time ("Take Quiz");
 *  - the solution is a file or a link, can be replaced until graded; late solutions are flagged.
 */
@Component({
  selector: 'app-section-content',
  imports: [DatePipe, FileUrlPipe, StarRatingComponent],
  templateUrl: './section-content.component.html',
})
export class SectionContentComponent {
  private readonly api = inject(StudentApi);
  private readonly modal = inject(NgbModal);
  private readonly notify = inject(NotifyService);

  readonly sectionId = input.required<number>();
  /** Position of the section in the course, for the "Section 2 of 3" caption. */
  readonly sectionNumber = input(0);
  readonly sectionCount = input(0);
  /** New course progress (0-100) after a video was watched to the end. */
  readonly progressChanged = output<number>();

  readonly section = signal<SectionContent | null>(null);
  readonly video = signal<PlayerVideo | null>(null);
  /** Assignment whose "replace solution" form is open. */
  readonly editing = signal<number | null>(null);
  readonly links: Record<number, string> = {};
  readonly files: Record<number, File | null> = {};
  private quizShown = false;

  constructor() {
    effect(() => {
      this.video.set(null);
      this.quizShown = false;
      this.load();
    });
  }

  load(): void {
    this.api.section(this.sectionId()).subscribe((s) => this.section.set(s));
  }

  /** Legacy testVideo(): after 25% of the video, show the section quiz once. */
  onTimeUpdate(event: Event): void {
    const player = event.target as HTMLVideoElement;
    if (this.quizShown || !this.section()?.hasQuiz || !player.duration) return;
    if ((player.currentTime / player.duration) * 100 > 25) {
      player.pause();
      this.quizShown = true;
      void this.openQuiz();
    }
  }

  /** The section quiz: graded, any number of attempts (the best score is kept). */
  async openQuiz(): Promise<void> {
    const exam = await firstValueFrom(this.api.quiz(this.sectionId()));
    const ref = this.modal.open(ExamModalComponent, { centered: true, size: 'lg', backdrop: 'static' });
    (ref.componentInstance as ExamModalComponent).exam = exam;
    await ref.result.catch(() => undefined);
  }

  /** Watched to the end: counts in the course progress (once per video). */
  onEnded(video: PlayerVideo): void {
    if (video.watched) return;
    this.api.completeVideo(video.id).subscribe((p) => {
      video.watched = true;
      this.section.update((s) => (s ? { ...s, videos: [...s.videos] } : s));
      this.progressChanged.emit(p.progressPercentage);
    });
  }

  isPastDeadline(a: PlayerAssignment): boolean {
    return new Date(a.deadLine).getTime() < Date.now();
  }

  canSubmit(a: PlayerAssignment): boolean {
    return !a.submission || (a.submission.grade === null && this.editing() === a.id);
  }

  onFile(assignmentId: number, event: Event): void {
    this.files[assignmentId] = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  async submit(assignmentId: number): Promise<void> {
    const link = this.links[assignmentId]?.trim() || null;
    const file = this.files[assignmentId] ?? null;
    if (!link === !file) {
      this.notify.error('Upload a file or enter a link (one of them).');
      return;
    }
    try {
      await firstValueFrom(this.api.submitAssignment(assignmentId, { link, file }));
      this.notify.success('Solution submitted.');
      this.editing.set(null);
      delete this.links[assignmentId];
      delete this.files[assignmentId];
      this.load();
    } catch (err) {
      if (!(err instanceof HttpErrorResponse)) this.notify.error((err as ProblemDetails)?.detail ?? 'Submission failed.');
    }
  }

  async addFeedback(): Promise<void> {
    const ref = this.modal.open(FeedbackModalComponent, { centered: true, size: 'lg' });
    (ref.componentInstance as FeedbackModalComponent).curriculumId = this.sectionId();
    const saved = await ref.result.catch(() => false);
    if (saved) {
      this.notify.success('Feedback added successfully.');
      this.load();
    }
  }
}
