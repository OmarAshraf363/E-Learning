import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InstructorApi } from '../data-access/instructor.api';
import { ExamQuestions } from '../data-access/instructor.models';

/** Legacy Instructor/Exam/Questions (and the Questions modal of the curriculum). Route: exams/:id/questions */
@Component({
  selector: 'app-exam-questions-page',
  imports: [RouterLink],
  template: `
    @if (data(); as d) {
      <header class="bf-page-head">
        <div>
          <nav aria-label="Breadcrumb" class="bf-page-kicker"><a routerLink="/instructor/exams">My Exams</a></nav>
          <h1>Questions for {{ d.examTitle }}</h1>
          <p>{{ d.questions.length }} {{ d.questions.length === 1 ? 'question' : 'questions' }}. Correct choices are marked in green.</p>
        </div>
        <a [routerLink]="['/instructor/exams', d.examId, 'questions', 'new']" class="btn btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Create New Question</a>
      </header>
      @if (d.questions.length) {
        <div class="bf-question-grid">
          @for (question of d.questions; track question.id; let i = $index) {
            <article class="bf-panel bf-question">
              <div class="bf-list-head">
                <span class="bf-muted">Question {{ i + 1 }}</span>
                <a class="btn btn-sm btn-quiet" [routerLink]="['/instructor/exams', d.examId, 'questions', question.id]">Edit</a>
              </div>
              <h5 class="bf-question-text">{{ question.questionText }}</h5>
              @if (question.choices.length) {
                <ul class="bf-choices">
                  @for (choice of question.choices; track $index) {
                    <li class="bf-choice" [class.correct]="choice.isCorrect" [class.list-group-item-success]="choice.isCorrect">
                      <span class="flex-grow-1">{{ choice.choiceText }}</span>
                      @if (choice.isCorrect) {
                        <span class="bf-badge bf-badge-success"><i class="fa-solid fa-check" aria-hidden="true"></i> Correct</span>
                      }
                    </li>
                  }
                </ul>
              } @else {
                <p class="bf-muted m-0">No choices available for this question.</p>
              }
            </article>
          }
        </div>
      } @else {
        <div class="bf-empty">
          <span class="bf-empty-icon"><i class="fa-solid fa-circle-question" aria-hidden="true"></i></span>
          <h3>No questions found for this exam.</h3>
          <p>Add a question with its choices, and mark the correct answer.</p>
        </div>
      }
    }
  `,
})
export class ExamQuestionsPageComponent {
  private readonly api = inject(InstructorApi);
  readonly id = input.required<string>();
  readonly data = signal<ExamQuestions | null>(null);

  constructor() {
    effect(() => this.api.questions(+this.id()).subscribe((d) => this.data.set(d)));
  }
}
