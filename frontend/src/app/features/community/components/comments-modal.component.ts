import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { CommunityApi } from '../data-access/community.api';
import { Comment } from '../data-access/community.models';
import { ReactionsModalComponent } from './reactions-modal.component';

/**
 * Legacy GetComments / GetReplies modal: comments with "Love" reaction, reply box and replies.
 * Set postId (comments of a post) or parentCommentId (replies of a comment).
 */
@Component({
  selector: 'app-comments-modal',
  imports: [DatePipe, FileUrlPipe],
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">{{ parentCommentId ? 'Replies' : 'Comments' }}</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="modal.close(changed)"></button>
    </div>
    <div class="modal-body bf-comments">
      @for (comment of comments(); track comment.id) {
        <div class="bf-comment">
          <img class="bf-avatar" [src]="comment.author.picture | fileUrl: 'images/default-avatar.svg'" alt="" />
          <div class="bf-comment-body">
            <div class="bf-comment-bubble">
              <span class="bf-comment-head"><strong>{{ comment.author.fullName }}</strong> <span class="bf-card-meta">{{ comment.createdAt | date: 'd MMM, HH:mm' }}</span></span>
              <p class="comment-content m-0">{{ comment.content }}</p>
            </div>
            <div class="bf-comment-actions">
              @if (!parentCommentId) {
                <button type="button" class="bf-post-btn react-btn" [class.active]="comment.reactedByMe" [attr.aria-pressed]="comment.reactedByMe" (click)="react(comment)">
                  <i class="fa-heart" [class.fa-solid]="comment.reactedByMe" [class.fa-regular]="!comment.reactedByMe" aria-hidden="true"></i> Love
                </button>
                <button type="button" class="bf-post-btn" [attr.aria-expanded]="replyOpen() === comment.id"
                        (click)="replyOpen.set(replyOpen() === comment.id ? null : comment.id)">
                  <i class="fa-solid fa-reply" aria-hidden="true"></i> Reply
                </button>
              }
              <button type="button" class="bf-post-count" (click)="showReactions(comment.id)">
                <span>{{ comment.reactionsCount }} {{ comment.reactionsCount === 1 ? 'reaction' : 'reactions' }}</span>
              </button>
              @if (!parentCommentId && comment.repliesCount) {
                <button type="button" class="bf-post-count" (click)="openReplies(comment)">
                  <span>{{ comment.repliesCount }} {{ comment.repliesCount === 1 ? 'reply' : 'replies' }}</span>
                </button>
              }
            </div>
            @if (!parentCommentId && replyOpen() === comment.id) {
              <div class="bf-reply-box">
                <textarea #reply class="form-control" rows="2" placeholder="Write a reply..." [attr.aria-label]="'Reply to ' + comment.author.fullName"></textarea>
                <button type="button" class="btn btn-primary btn-sm align-self-end" (click)="submitReply(comment, reply.value); reply.value = ''">Post Reply</button>
              </div>
            }
          </div>
        </div>
      } @empty {
        <div class="bf-empty py-4">
          <h3>No comments yet.</h3>
          <p>Be the first to comment.</p>
        </div>
      }
    </div>
  `,
})
export class CommentsModalComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  private readonly api = inject(CommunityApi);
  private readonly modals = inject(NgbModal);

  postId?: number;
  parentCommentId?: number;
  changed = false;

  readonly comments = signal<Comment[]>([]);
  readonly replyOpen = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const source = this.parentCommentId ? this.api.replies(this.parentCommentId) : this.api.comments(this.postId!);
    source.subscribe((c) => this.comments.set(c));
  }

  async react(comment: Comment): Promise<void> {
    const result = await firstValueFrom(this.api.reactToComment(comment.id));
    this.comments.update((list) =>
      list.map((c) => (c.id === comment.id ? { ...c, reactedByMe: result.state === 'Add', reactionsCount: result.count } : c)),
    );
  }

  async submitReply(comment: Comment, content: string): Promise<void> {
    if (!content.trim()) return;
    await firstValueFrom(this.api.addReply(comment.id, content));
    this.changed = true;
    this.replyOpen.set(null);
    this.load();
  }

  showReactions(commentId: number): void {
    const ref = this.modals.open(ReactionsModalComponent, { centered: true });
    (ref.componentInstance as ReactionsModalComponent).source = this.api.commentReactions(commentId);
  }

  openReplies(comment: Comment): void {
    const ref = this.modals.open(CommentsModalComponent, { centered: true, size: 'lg', scrollable: true });
    (ref.componentInstance as CommentsModalComponent).parentCommentId = comment.id;
  }
}
