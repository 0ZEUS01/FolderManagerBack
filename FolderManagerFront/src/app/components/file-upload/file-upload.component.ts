import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEventType, HttpEvent } from '@angular/common/http';
import { FileService } from '../../services/file.service';
import { FileSizePipe } from '../../pipes/file-size.pipe';

interface UploadFile {
  file: File;
  progress: number;
  error?: string;
  name: string;
  size: number;
}

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
  imports: [CommonModule, FileSizePipe],
  standalone: true
})
export class FileUploadComponent {
  @Input() currentFolderId: string | null = null;
  @Output() uploadComplete = new EventEmitter<void>();

  files: UploadFile[] = [];
  isUploading = false;
  isDragging = false;

  constructor(private fileService: FileService) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      Array.from(input.files).forEach(file => {
        this.files.push({
          file,
          progress: 0,
          name: file.name,
          size: file.size
        });
      });
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files) {
      Array.from(event.dataTransfer.files).forEach(file => {
        this.files.push({
          file,
          progress: 0,
          name: file.name,
          size: file.size
        });
      });
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  removeFile(index: number): void {
    this.files.splice(index, 1);
  }

  getProgressWidth(file: UploadFile): string {
    return `${file.progress}%`;
  }

  uploadFiles(): void {
    this.isUploading = true;
    let completedUploads = 0;

    this.files.forEach((fileObj) => {
      this.fileService.uploadFile(fileObj.file, this.currentFolderId).subscribe({
        next: (event: HttpEvent<any>) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            fileObj.progress = Math.round(100 * event.loaded / event.total);
          } else if (event.type === HttpEventType.Response) {
            completedUploads++;
            if (completedUploads === this.files.length) {
              this.uploadComplete.emit();
              this.files = [];
              this.isUploading = false;
            }
          }
        },
        error: (error) => {
          fileObj.error = 'Upload failed';
          this.isUploading = false;
          console.error('Upload error:', error);
        }
      });
    });
  }
}
