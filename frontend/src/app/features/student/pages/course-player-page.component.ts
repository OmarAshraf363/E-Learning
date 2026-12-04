import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { NotifyService } from '../../../core/ui/notify.service';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StarRatingComponent } from '../../../shared/components/star-rating.component';
import { FeedbackModalComponent } from '../components/feedback-modal.component';
import { SectionContentComponent } from '../components/section-content.component';
import { StudentApi } from '../data-access/student.api';
import { ExamModalComponent } from '../components/exam-modal.component';
import { CourseFeedback, CoursePlayer, StudentExamRow } from '../data-access/student.models';

/**
 * Course player (Key Screens "CoursePlayer" artboard): sections and exams on the left, the selected
 * section, then the course feedback.
 * Second plan: the course progress bar (videos watched to the end) and the course exams
 * ("Start Exam": one attempt, opens on its exam date; the score shows after it's taken).
 */
@Component({
  selector: 'app-course-player-page',
  imports: [RouterLink, DatePipe, FileUrlPipe, StarRatingComponent, SectionContentComponent],
  templateUrl: './course-player-page.component.html',
})
export class CoursePlayerPageComponent {
  private readonly api = inject(StudentApi);
  private readonly modal = inject(NgbModal);
  private readonly notify = inject(NotifyService);

  readonly id = input.required<string>();
  readonly player = signal<CoursePlayer | null>(null);
  readonly selectedSection = signal<number | null>(null);
  readonly exams = signal<StudentExamRow[]>([]);

  constructor() {
    effect(() => {
      this.load();
      this.loadExams();
    });
  }

  /** 1-based position of the selected section. */
  readonly sectionNumber = computed(() => (this.player()?.sections.findIndex((s) => s.id === this.selectedSection()) ?? -1) + 1);

  load(): void {
    this.api.coursePlayer(+this.id()).subscribe((p) => {
      this.player.set(p);
      // Open the first section so the page never starts empty.
      if (this.selectedSection() === null && p.sections.length) this.selectedSection.set(p.sections[0].id);
    });
  }

  loadExams(): void {
    this.api.courseExams(+this.id()).subscribe((e) => this.exams.set(e));
  }

  onProgress(percent: number): void {
    this.player.update((p) => (p ? { ...p, progressPercentage: percent } : p));
  }

  async startExam(row: StudentExamRow): Promise<void> {
    if (!(await this.notify.confirm(`${row.questionsCount} question(s). You can take this exam only once.`, `Start "${row.title}"?`))) return;
    const exam = await firstValueFrom(this.api.exam(row.id));
    const ref = this.modal.open(ExamModalComponent, { centered: true, size: 'lg', backdrop: 'static', keyboard: false });
    (ref.componentInstance as ExamModalComponent).exam = exam;
    await ref.result.catch(() => undefined);
    this.loadExams();
  }

  async feedback(existing?: CourseFeedback): Promise<void> {
    const ref = this.modal.open(FeedbackModalComponent, { centered: true, size: 'lg' });
    const instance = ref.componentInstance as FeedbackModalComponent;
    instance.courseId = +this.id();
    instance.feedback = existing;
    if (await ref.result.catch(() => false)) {
      this.notify.success(existing ? 'Feedback updated successfully.' : 'Feedback added successfully.');
      this.load();
    }
  }

  async deleteFeedback(id: number): Promise<void> {
    if (!(await this.notify.confirm())) return;
    await firstValueFrom(this.api.deleteFeedback(id));
    this.load();
  }
}
