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
  standalone: true,
  imports: [CommonModule, FileSizePipe],
  template: `
    <div class="file-upload"
         [class.dragging]="isDragging"
         (dragover)="onDragOver($event)"
         (dragleave)="onDragLeave($event)"
         (drop)="onDrop($event)">
      
      <div class="upload-content">
        <i class="fas fa-cloud-upload-alt"></i>
        <p>Drag and drop files here or</p>
        <label class="upload-button">
          <span>Choose Files</span>
          <input type="file" 
                 multiple 
                 (change)="onFileSelected($event)"
                 style="display: none;">
        </label>
      </div>

      <div class="upload-list" *ngIf="files.length > 0">
        <div class="file-item" *ngFor="let file of files">
          <div class="file-info">
            <i class="fas fa-file"></i>
            <span class="file-name">{{ file.file.name }}</span>
            <span class="file-size">{{ file.file.size | fileSize }}</span>
          </div>
          <div class="file-progress">
            <div class="progress-bar">
              <div class="progress" [style.width]="getProgressWidth(file)"></div>
            </div>
            <span class="progress-text">{{ file.progress }}%</span>
          </div>
        </div>
      </div>

      <div class="error-message" *ngIf="error">
        {{ error }}
      </div>

      <div class="upload-actions" *ngIf="files.length > 0 && !isUploading">
        <button class="upload-button" (click)="uploadFiles()">
          Upload Files
        </button>
      </div>
    </div>
  `,
  styles: [`
    .file-upload {
      border: 2px dashed #ccc;
      border-radius: 8px;
      padding: 2rem;
      text-align: center;
      background-color: #fff;
      transition: all 0.3s ease;

      &.dragging {
        border-color: #1976d2;
        background-color: #e3f2fd;
      }
    }

    .upload-content {
      i {
        font-size: 3rem;
        color: #666;
        margin-bottom: 1rem;
      }

      p {
        color: #666;
        margin-bottom: 1rem;
      }
    }

    .upload-button {
      display: inline-block;
      padding: 0.75rem 1.5rem;
      background-color: #1976d2;
      color: white;
      border-radius: 4px;
      cursor: pointer;
      transition: background-color 0.3s ease;
      border: none;

      &:hover {
        background-color: #1565c0;
      }

      &:disabled {
        background-color: #ccc;
        cursor: not-allowed;
      }
    }

    .upload-list {
      margin-top: 2rem;
      border-top: 1px solid #eee;
      padding-top: 1rem;

      .file-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem;
        background-color: #f8f9fa;
        border-radius: 4px;
        margin-bottom: 0.5rem;

        .file-info {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex: 1;

          i {
            color: #666;
          }

          .file-name {
            color: #333;
            flex: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .file-size {
            color: #666;
            font-size: 0.875rem;
            white-space: nowrap;
          }
        }

        .file-progress {
          display: flex;
          align-items: center;
          gap: 1rem;
          min-width: 200px;

          .progress-bar {
            flex: 1;
            height: 4px;
            background-color: #eee;
            border-radius: 2px;
            overflow: hidden;

            .progress {
              height: 100%;
              background-color: #1976d2;
              transition: width 0.3s ease;
            }
          }

          .progress-text {
            min-width: 4ch;
            color: #666;
            font-size: 0.875rem;
          }
        }
      }
    }

    .error-message {
      margin-top: 1rem;
      padding: 0.75rem;
      background-color: #ffebee;
      color: #c62828;
      border-radius: 4px;
    }

    .upload-actions {
      margin-top: 1rem;
    }
  `]
})
export class FileUploadComponent {
  @Input() currentFolderId: number | null = null;
  @Output() fileUploaded = new EventEmitter<void>();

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
                this.fileUploaded.emit();
                this.reset();
              }
            }
          },
          error: (err) => {
            console.error('Error uploading file:', err);
            fileObj.error = 'Upload failed';
            this.error = 'Failed to upload ' + fileObj.file.name + '. Please try again.';
            this.isUploading = false;
          }
        });
    });
  }

  getProgressWidth(file: UploadFile): string {
    return file.progress + '%';
  }

  reset() {
    this.files = [];
    this.error = null;
    this.isUploading = false;
  }
}
