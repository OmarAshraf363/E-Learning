import { Component, inject, OnInit, signal } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { StudentApi } from '../data-access/student.api';
import { QuickAccess } from '../data-access/student.models';

/** Legacy Student/DashBoard/QuickAccess: every section's videos, references and assignments. */
@Component({
  selector: 'app-quick-access-modal',
  imports: [FileUrlPipe],
  template: `
    <div class="modal-header">
      <h2 class="modal-title">{{ data()?.courseName ?? 'Course content' }}</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      @if (data(); as d) {
        <div class="bf-stack bf-gap-5">
          @for (section of d.sections; track $index) {
            <section class="bf-stack">
              <div>
                <h3 class="bf-panel-title mb-1">{{ section.title }}</h3>
                @if (section.content) { <p class="bf-muted m-0 bf-caption">{{ section.content }}</p> }
              </div>
              <div class="bf-qa-grid">
                <div>
                  <h4 class="bf-qa-head">Videos</h4>
                  @for (video of section.videos; track video.id) {
                    <a class="resource-card bf-ref-link" [href]="video.url | fileUrl" target="_blank" rel="noopener"><i class="fa-solid fa-circle-play" aria-hidden="true"></i> {{ video.title }}</a>
                  } @empty { <p class="bf-caption bf-muted m-0">No videos.</p> }
                </div>
                <div>
                  <h4 class="bf-qa-head">References</h4>
                  @for (ref of section.resources; track ref.id) {
                    <a class="resource-card bf-ref-link" [href]="ref.url" target="_blank" rel="noopener"><i class="fa-solid fa-link" aria-hidden="true"></i> {{ ref.title }}</a>
                  } @empty { <p class="bf-caption bf-muted m-0">No references.</p> }
                </div>
                <div>
                  <h4 class="bf-qa-head">Assignments</h4>
                  @for (a of section.assignments; track a.id) {
                    <div class="resource-card">
                      <a class="bf-ref-link" [href]="a.url | fileUrl" target="_blank" rel="noopener"><i class="fa-regular fa-file-lines" aria-hidden="true"></i> {{ a.title }}</a>
                      @if (a.submission) { <span class="bf-badge bf-badge-success ms-1">Submitted</span> }
                    </div>
                  } @empty { <p class="bf-caption bf-muted m-0">No assignments.</p> }
                </div>
              </div>
            </section>
          } @empty {
            <p class="bf-muted m-0">This course has no content yet.</p>
          }
        </div>
      } @else {
        <div class="text-center py-5"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div></div>
      }
    </div>
    <div class="modal-footer"><button type="button" class="btn btn-secondary" (click)="modal.dismiss()">Close</button></div>
  `,
})
export class QuickAccessModalComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  private readonly api = inject(StudentApi);

  courseId!: number;
  readonly data = signal<QuickAccess | null>(null);

  ngOnInit(): void {
    this.api.quickAccess(this.courseId).subscribe((d) => this.data.set(d));
  }
}
