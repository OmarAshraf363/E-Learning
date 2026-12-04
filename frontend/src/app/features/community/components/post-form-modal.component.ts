import { Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom } from 'rxjs';
import { FormErrorsComponent } from '../../../shared/components/form-errors.component';
import { applyServerErrors } from '../../../shared/forms.util';
import { FileUrlPipe } from '../../../shared/pipes/file-url.pipe';
import { CommunityApi } from '../data-access/community.api';
import { Post } from '../data-access/community.models';

/** Legacy Community/UpsertPost modal: content, key words and an image (with preview). */
@Component({
  selector: 'app-post-form-modal',
  imports: [ReactiveFormsModule, FormErrorsComponent, FileUrlPipe],
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">{{ post ? 'Edit Post' : 'Create New Post' }}</h2>
      <button type="button" class="btn-close" aria-label="Close" (click)="modal.dismiss()"></button>
    </div>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <div class="modal-body bf-form">
        @for (message of generalErrors(); track message) { <div class="alert alert-danger m-0">{{ message }}</div> }
        <div>
          <label for="post-content" class="form-label">Content</label>
          <textarea id="post-content" formControlName="content" class="form-control" rows="4" placeholder="Ask a question or share something with your community"></textarea>
          <app-form-errors [control]="form.controls.content" />
        </div>

        <div>
          <div class="bf-list-head mb-2">
            <span class="form-label m-0">Key words</span>
            <button type="button" class="btn btn-sm btn-quiet" (click)="addKeyWord()"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add Key Word</button>
          </div>
          @for (control of form.controls.keyWords.controls; track control; let i = $index) {
            <div class="input-group mb-2">
              <span class="input-group-text">#</span>
              <input [formControl]="control" class="form-control" placeholder="Enter word" [attr.aria-label]="'Key word ' + (i + 1)" />
              <button type="button" class="btn btn-outline-secondary" title="Remove key word" (click)="form.controls.keyWords.removeAt(i)">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          } @empty {
            <p class="bf-muted small m-0">Key words help others find your post.</p>
          }
        </div>

        <div>
          <span class="form-label d-block">Image</span>
          @if (preview()) {
            <div class="bf-attach-preview">
              <img [src]="preview()" alt="your image" />
              <button type="button" class="btn btn-sm btn-quiet text-danger" (click)="removeImage()"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Remove image</button>
            </div>
          } @else if (post?.attachment) {
            <div class="bf-attach-preview"><img [src]="post!.attachment | fileUrl" alt="current image" /></div>
          }
          <label class="btn btn-sm btn-quiet" for="post-image"><i class="fa-solid fa-image" aria-hidden="true"></i> {{ preview() || post?.attachment ? 'Change image' : 'Add Image' }}</label>
          <input id="post-image" class="visually-hidden" type="file" accept="image/*" (change)="onFile($event)" />
          <app-form-errors [control]="form.controls.attachment" />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-quiet" (click)="modal.dismiss()">Cancel</button>
        <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ post ? 'Update Post' : 'Create Post' }}</button>
      </div>
    </form>
  `,
})
export class PostFormModalComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  private readonly api = inject(CommunityApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  post?: Post;
  communityId: number | null = null;

  readonly saving = signal(false);
  readonly preview = signal<string | null>(null);
  readonly generalErrors = signal<string[]>([]);
  readonly form = this.fb.group({
    content: ['', Validators.required],
    keyWords: this.fb.array<FormControl<string>>([]),
    attachment: new FormControl<File | null>(null),
  });

  ngOnInit(): void {
    if (this.post) {
      this.form.patchValue({ content: this.post.content });
      this.post.keyWords.forEach((k) => this.addKeyWord(k));
    }
  }

  addKeyWord(value = ''): void {
    (this.form.controls.keyWords as FormArray<FormControl<string>>).push(this.fb.control(value));
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.form.controls.attachment.setValue(file);
    this.preview.set(file ? URL.createObjectURL(file) : null);
  }

  removeImage(): void {
    this.form.controls.attachment.setValue(null);
    this.preview.set(null);
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const body = { ...v, communityId: this.post?.communityId ?? this.communityId };
    try {
      const saved = await firstValueFrom(this.post ? this.api.updatePost(this.post.id, body) : this.api.createPost(body));
      this.modal.close(saved);
    } catch (err) {
      this.generalErrors.set(applyServerErrors(this.form, err));
    } finally {
      this.saving.set(false);
    }
  }
}
