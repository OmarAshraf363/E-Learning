import { Component, computed, inject, signal } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { StudentApi } from '../data-access/student.api';
import { ExamResult, TakeExam } from '../data-access/student.models';

/**
 * Takes a section quiz (after 25% of a video, legacy GetQuestion stepper) or a course exam.
 * Second plan: the answers are graded by the API; the result shows the score and the correct answers.
 * A question is correct only when exactly the correct choices are selected (choices are checkboxes,
 * a question can have more than one correct answer).
 * The modal closes with the result (or undefined when it was closed without submitting).
 */
@Component({
  selector: 'app-exam-modal',
  styles: `
    .choice { cursor: pointer; }
    .choice.correct { background: #d1e7dd; }
    .choice.wrong { background: #f8d7da; }
  `,
  template: `
    <div class="modal-header bg-dark text-white">
      <h5 class="modal-title">{{ exam.isQuiz ? 'Quick Quiz' : exam.title }}</h5>
      <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="close()"></button>
    </div>
    <div class="modal-body">
      @if (result(); as r) {
        <div class="text-center mb-3" id="exam-result">
          <h3>Your score: {{ r.score }}%</h3>
          <p class="mb-0">{{ r.correctAnswers }} of {{ r.totalQuestions }} questions correct</p>
          @if (exam.isQuiz) {
            <small class="text-muted">Best score: {{ r.bestScore }}% (you can retake the quiz any time)</small>
          }
        </div>
        @for (q of r.questions; track q.questionId; let i = $index) {
          <div class="mb-3">
            <h6>
              @if (q.isCorrect) { <i class="fas fa-check-circle text-success"></i> } @else { <i class="fas fa-times-circle text-danger"></i> }
              {{ i + 1 }}. {{ q.questionText }}
            </h6>
            <ul class="list-unstyled ms-3">
              @for (c of q.choices; track c.id) {
                <li class="choice px-2 rounded" [class.correct]="q.correctChoiceIds.includes(c.id)"
                    [class.wrong]="q.selectedChoiceIds.includes(c.id) && !q.correctChoiceIds.includes(c.id)">
                  <input type="checkbox" class="me-2" disabled [checked]="q.selectedChoiceIds.includes(c.id)" /> {{ c.text }}
                </li>
              }
            </ul>
          </div>
        }
      } @else if (current(); as q) {
        <div class="question-container">
          <small class="text-muted">Question {{ index() + 1 }} of {{ exam.questions.length }}</small>
          <h4>{{ q.questionText }}</h4>
          <p class="text-muted small">Select all the correct answers.</p>
          <ul class="list-unstyled">
            @for (choice of q.choices; track choice.id) {
              <li>
                <label class="choice">
                  <input type="checkbox" class="me-2" [checked]="isSelected(q.id, choice.id)" (change)="toggle(q.id, choice.id)" />
                  {{ choice.text }}
                </label>
              </li>
            }
          </ul>
          <div class="d-flex justify-content-between">
            <button type="button" class="btn btn-secondary" [disabled]="index() === 0" (click)="index.set(index() - 1)">Previous Question</button>
            @if (isLast()) {
              <button type="button" class="btn btn-success" [disabled]="submitting()" (click)="submit()">Submit</button>
            } @else {
              <button type="button" class="btn btn-primary" (click)="index.set(index() + 1)">Next Question</button>
            }
          </div>
        </div>
      } @else {
        <div>No Found Questions</div>
      }
    </div>
  `,
})
export class ExamModalComponent {
  readonly modal = inject(NgbActiveModal);
  private readonly api = inject(StudentApi);

  /** Set by the opener. */
  exam!: TakeExam;

  readonly index = signal(0);
  readonly answers = signal<Record<number, number[]>>({});
  readonly result = signal<ExamResult | null>(null);
  readonly submitting = signal(false);

  readonly current = computed(() => this.exam?.questions[this.index()]);
  readonly isLast = computed(() => this.index() === this.exam.questions.length - 1);

  isSelected(questionId: number, choiceId: number): boolean {
    return this.answers()[questionId]?.includes(choiceId) ?? false;
  }

  toggle(questionId: number, choiceId: number): void {
    const selected = this.answers()[questionId] ?? [];
    this.answers.set({
      ...this.answers(),
      [questionId]: selected.includes(choiceId) ? selected.filter((id) => id !== choiceId) : [...selected, choiceId],
    });
  }

  async submit(): Promise<void> {
    this.submitting.set(true);
    try {
      const answers = Object.entries(this.answers()).map(([questionId, choiceIds]) => ({ questionId: +questionId, choiceIds }));
      this.result.set(await firstValueFrom(this.api.submitExam(this.exam.examId, { answers })));
    } finally {
      this.submitting.set(false);
    }
  }

  close(): void {
    this.modal.close(this.result() ?? undefined);
  }
}
