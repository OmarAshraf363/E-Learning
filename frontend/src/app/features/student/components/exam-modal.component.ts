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
  template: `
    <div class="modal-header">
      <h2 class="modal-title">{{ exam.isQuiz ? 'Quick quiz' : exam.title }}</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="close()"></button>
    </div>
    <div class="modal-body">
      @if (result(); as r) {
        <div class="bf-exam-result" id="exam-result">
          <h3 class="bf-title-2 m-0">Your score: {{ r.score }}%</h3>
          <p class="m-0">{{ r.correctAnswers }} of {{ r.totalQuestions }} questions correct</p>
          @if (exam.isQuiz) {
            <span class="bf-caption bf-muted">Best score: {{ r.bestScore }}%. You can retake the quiz any time.</span>
          }
        </div>
        @for (q of r.questions; track q.questionId; let i = $index) {
          <div class="bf-question">
            <h4 class="bf-question-text">
              @if (q.isCorrect) {
                <i class="fa-solid fa-circle-check bf-ok" aria-label="Correct"></i>
              } @else {
                <i class="fa-solid fa-circle-xmark bf-bad" aria-label="Wrong"></i>
              }
              {{ i + 1 }}. {{ q.questionText }}
            </h4>
            <ul class="bf-choices">
              @for (c of q.choices; track c.id) {
                <li class="bf-choice" [class.correct]="q.correctChoiceIds.includes(c.id)"
                    [class.wrong]="q.selectedChoiceIds.includes(c.id) && !q.correctChoiceIds.includes(c.id)">
                  <input type="checkbox" class="form-check-input m-0" disabled [checked]="q.selectedChoiceIds.includes(c.id)" />
                  <span>{{ c.text }}</span>
                  @if (q.correctChoiceIds.includes(c.id)) { <span class="bf-caption ms-auto">Correct answer</span> }
                </li>
              }
            </ul>
          </div>
        }
      } @else if (current(); as q) {
        <div class="bf-question">
          <div class="bf-progress mb-2">
            <div class="bf-progress-head"><span>Question {{ index() + 1 }} of {{ exam.questions.length }}</span></div>
            <div class="bf-track"><div class="bf-fill" [style.width.%]="((index() + 1) * 100) / exam.questions.length"></div></div>
          </div>
          <h3 class="bf-question-text">{{ q.questionText }}</h3>
          <p class="bf-caption bf-muted m-0">Select all the correct answers.</p>
          <ul class="bf-choices">
            @for (choice of q.choices; track choice.id) {
              <li>
                <label class="bf-choice bf-choice-pick">
                  <input type="checkbox" class="form-check-input m-0" [checked]="isSelected(q.id, choice.id)" (change)="toggle(q.id, choice.id)" />
                  <span>{{ choice.text }}</span>
                </label>
              </li>
            }
          </ul>
          <div class="d-flex justify-content-between gap-2">
            <button type="button" class="btn btn-secondary" [disabled]="index() === 0" (click)="index.set(index() - 1)">Previous Question</button>
            @if (isLast()) {
              <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="submit()">Submit</button>
            } @else {
              <button type="button" class="btn btn-primary" (click)="index.set(index() + 1)">Next Question</button>
            }
          </div>
        </div>
      } @else {
        <p class="bf-muted m-0">This exam has no questions yet.</p>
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
