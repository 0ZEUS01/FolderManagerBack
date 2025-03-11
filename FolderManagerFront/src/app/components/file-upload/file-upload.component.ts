import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FileService } from '../../services/file.service';
import { HttpEventType } from '@angular/common/http';

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss']
})
export class FileUploadComponent {
  @Input() currentFolderId: string | null = null;
  @Output() uploadComplete = new EventEmitter<void>();
  
  isDragging = false;
  files: { file: File; progress: number }[] = [];

  constructor(private fileService: FileService) {}

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files) {
      this.handleFiles(Array.from(files));
    }
  }

  onFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.handleFiles(Array.from(input.files));
    }
  }

  handleFiles(newFiles: File[]) {
    const filesToAdd = newFiles.map(file => ({ file, progress: 0 }));
    this.files = [...this.files, ...filesToAdd];
    
    filesToAdd.forEach(fileObj => {
      this.uploadFile(fileObj);
    });
  }

  uploadFile(fileObj: { file: File; progress: number }) {
    this.fileService.uploadFile(fileObj.file, this.currentFolderId)
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            fileObj.progress = Math.round(100 * event.loaded / event.total);
          } else if (event.type === HttpEventType.Response) {
            this.removeFile(this.files.indexOf(fileObj));
            if (this.files.length === 0) {
              this.uploadComplete.emit();
            }
          }
        },
        error: (error) => {
          console.error(`Error uploading ${fileObj.file.name}:`, error);
          this.removeFile(this.files.indexOf(fileObj));
        }
      });
  }

  removeFile(index: number) {
    this.files.splice(index, 1);
  }

  getProgressWidth(file: { progress: number }): string {
    return `${file.progress}%`;
  }
}
