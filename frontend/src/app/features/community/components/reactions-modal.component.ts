import { Component, inject, OnInit, signal } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { Reaction } from '../data-access/community.models';

/** Legacy GetReaction / GetCommentReaction: who reacted and how. Set `source` before opening. */
@Component({
  selector: 'app-reactions-modal',
  imports: [FileUrlPipe],
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">Reactions</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      <div class="bf-people">
        @for (r of reactions(); track $index) {
          <div class="bf-person">
            <img class="bf-avatar" [src]="r.userPicture | fileUrl: 'images/default-avatar.svg'" alt="" />
            <span class="flex-grow-1"><strong class="user-name">{{ r.userFullName }}</strong></span>
            <span class="bf-reaction-type" [attr.aria-label]="'Reacted with ' + r.type">{{ r.type }}</span>
          </div>
        } @empty {
          <p class="bf-muted m-0">No reactions yet.</p>
        }
      </div>
    </div>
  `,
})
export class ReactionsModalComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  source!: Observable<Reaction[]>;
  readonly reactions = signal<Reaction[]>([]);

  ngOnInit(): void {
    this.source.subscribe((r) => this.reactions.set(r));
  }
}
