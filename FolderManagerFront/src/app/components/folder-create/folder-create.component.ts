import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FolderService } from '../../services/folder.service';

@Component({
  selector: 'app-folder-create',
  templateUrl: './folder-create.component.html',
  styleUrls: ['./folder-create.component.scss']
})
export class FolderCreateComponent {
  @Input() parentFolderId: string | null = null;
  @Output() created = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  folderForm: FormGroup;
  isSubmitting = false;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private folderService: FolderService
  ) {
    this.folderForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(255)]]
    });
  }

  onSubmit() {
    if (this.folderForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.error = null;

      this.folderService.createFolder(
        this.folderForm.get('name')?.value,
        this.parentFolderId
      ).subscribe({
        next: () => {
          this.created.emit();
          this.folderForm.reset();
        },
        error: (err) => {
          this.error = 'Failed to create folder. Please try again.';
          console.error('Error creating folder:', err);
        },
        complete: () => {
          this.isSubmitting = false;
        }
      });
    }
  }

  onCancel() {
    this.cancel.emit();
    this.folderForm.reset();
  }
}
