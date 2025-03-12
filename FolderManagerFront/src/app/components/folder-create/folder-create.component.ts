import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { FolderService } from '../../services/folder.service';

@Component({
  selector: 'app-folder-create',
  templateUrl: './folder-create.component.html',
  styleUrls: ['./folder-create.component.scss'],
  imports: [CommonModule, ReactiveFormsModule],
  standalone: true
})
export class FolderCreateComponent {
  @Input() parentFolderId: string | null = null;
  @Output() folderCreated = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  folderForm: FormGroup;
  error: string | null = null;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private folderService: FolderService
  ) {
    this.folderForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(255)]]
    });
  }

  onSubmit(): void {
    if (this.folderForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.error = null;

      this.folderService.createFolder(this.folderForm.value.name, this.parentFolderId)
        .subscribe({
          next: () => {
            this.folderCreated.emit();
            this.folderForm.reset();
            this.isSubmitting = false;
          },
          error: (err) => {
            console.error('Error creating folder:', err);
            this.error = 'Failed to create folder. Please try again.';
            this.isSubmitting = false;
          }
        });
    }
  }

  onCancel(): void {
    this.folderForm.reset();
    this.cancel.emit();
  }
}
