import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEventType } from '@angular/common/http';
import { FileService } from '../../services/file.service';
import { FileSizePipe } from '../../pipes/file-size.pipe';

interface UploadFile {
  file: File;
  progress: number;
  error?: string;
}

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
  imports: [CommonModule, FileSizePipe],
  standalone: true
})
export class FileUploadComponent {
  @Input() currentFolderId: number | null = null;
  @Output() uploadComplete = new EventEmitter<void>();

  files: UploadFile[] = [];
  isDragging = false;
  isUploading = false;
  error: string | null = null;

  constructor(private fileService: FileService) {}

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.addFiles(Array.from(input.files));
    }
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files) {
      this.addFiles(Array.from(event.dataTransfer.files));
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  addFiles(newFiles: File[]) {
    newFiles.forEach(file => {
      this.files.push({
        file,
        progress: 0
      });
    });
  }

  removeFile(index: number) {
    if (!this.isUploading) {
      this.files.splice(index, 1);
    }
  }

  uploadFiles() {
    if (this.files.length === 0) return;
    
    this.isUploading = true;
    this.error = null;
    let completedUploads = 0;

    this.files.forEach((fileObj, index) => {
      this.fileService.uploadFile(fileObj.file, this.currentFolderId)
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              fileObj.progress = Math.round(100 * event.loaded / event.total);
            } else if (event.type === HttpEventType.Response) {
              completedUploads++;
              if (completedUploads === this.files.length) {
                this.uploadComplete.emit();
                this.reset();
              }
            }
          },
          error: (err) => {
            console.error('Error uploading file:', err);
            fileObj.error = 'Upload failed';
            this.error = `Failed to upload ${fileObj.file.name}. Please try again.`;
            this.isUploading = false;
          }
        });
    });
  }

  getProgressWidth(file: UploadFile): string {
    return `${file.progress}%`;
  }

  reset() {
    this.files = [];
    this.error = null;
    this.isUploading = false;
  }
}
