import { Component, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { NotifyService } from '../../../core/ui/notify.service';
import { openFormModal } from '../../../shared/components/form-modal.component';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { InstructorApi } from '../data-access/instructor.api';
import { CourseStudent } from '../data-access/instructor.models';

/** Legacy Instructor/Student/Index (+ InsertFeedBack modal). ?courseId= selects the course. */
@Component({
  selector: 'app-students-page',
  imports: [FileUrlPipe],
  template: `
    <header class="bf-page-head">
      <div>
        <h1>Students</h1>
        <p>Pick a course to see who is enrolled and send them feedback.</p>
      </div>
    </header>
    <div class="bf-toolbar">
      <div class="bf-toolbar-field">
        <label for="course" class="form-label">Course</label>
        <select id="course" class="form-select" (change)="selectCourse($any($event.target).value)">
          <option value="">-- Select Course --</option>
          @for (course of courses(); track course.id) {
            <option [value]="course.id" [selected]="'' + course.id === courseId()">{{ course.name }}</option>
          }
        </select>
      </div>
    </div>

    @if (courseId()) {
      <div class="bf-table-wrap">
        <table class="table align-middle mb-0">
          <thead>
            <tr><th scope="col">Student</th><th scope="col">Email</th><th scope="col" class="bf-num">GPA</th><th scope="col" class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            @for (student of students(); track student.id) {
              <tr>
                <td>
                  <span class="bf-person">
                    <img class="bf-avatar" [src]="student.picture | fileUrl: 'images/default-avatar.svg'" alt="" />
                    <strong>{{ student.fullName }}</strong>
                  </span>
                </td>
                <td>{{ student.email }}</td>
                <td class="bf-num">{{ student.gpa }}</td>
                <td>
                  <div class="bf-actions">
                    <button type="button" class="btn btn-sm btn-quiet" (click)="feedback(student)">Add Feedback</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="text-center bf-muted py-4">No students enrolled in this course.</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="bf-empty">
        <span class="bf-empty-icon"><i class="fa-solid fa-users" aria-hidden="true"></i></span>
        <h3>Select a course</h3>
        <p>Its enrolled students will be listed here.</p>
      </div>
    }
  `,
})
export class StudentsPageComponent {
  private readonly api = inject(InstructorApi);
  private readonly modal = inject(NgbModal);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);

  readonly courseId = input<string>();
  readonly courses = toSignal(this.api.courseLookup(), { initialValue: [] });
  readonly students = signal<CourseStudent[]>([]);

  constructor() {
    effect(() => {
      const id = this.courseId();
      if (id) this.api.students(+id).subscribe((s) => this.students.set(s));
      else this.students.set([]);
    });
  }

  selectCourse(value: string): void {
    void this.router.navigate([], { queryParams: { courseId: value || null } });
  }

  async feedback(student: CourseStudent): Promise<void> {
    const result = await openFormModal<{ content: string }>(this.modal, {
      title: 'Submit Feedback',
      fields: [{ name: 'content', label: 'Content', type: 'textarea', required: true }],
      submitText: 'Submit Feedback',
      submit: (v) => firstValueFrom(this.api.addFeedback({ studentId: student.id, content: v.content })),
    });
    if (result !== undefined) this.notify.success('Added Successfully');
  }
}
