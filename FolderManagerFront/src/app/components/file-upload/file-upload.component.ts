import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { FileService } from '../../services/file.service';
import { FileSizePipe } from '../../pipes/file-size.pipe';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { FileConflictDialogComponent, FileConflictDialogResult } from '../file-conflict-dialog/file-conflict-dialog.component';
import { firstValueFrom } from 'rxjs';

interface FileUpload {
  file: File;
  progress: number;
  error?: string;
  exists?: boolean;
  confirmed?: boolean;
  newName?: string;
}

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule, FileSizePipe, MatButtonModule],
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss']
})
export class FileUploadComponent implements OnInit {
  @Input() currentFolderId: number | null = null;
  @Output() fileUploaded = new EventEmitter<void>();
  @Output() showingConflictDialog = new EventEmitter<boolean>();

  files: FileUpload[] = [];
  isDragging = false;
  isUploading = false;
  error: string | null = null;
  existingFileNames: string[] = [];
  currentConflictFile: FileUpload | null = null;

  constructor(private fileService: FileService, private dialog: MatDialog) {}

  ngOnInit() {
    this.loadExistingFiles();
  }

  async loadExistingFiles() {
    try {
      // Get all existing files in the current folder
      const files = await firstValueFrom(this.fileService.getFiles(this.currentFolderId));
      this.existingFileNames = files.map(file => file.name);
    } catch (error) {
      console.error('Error loading existing files:', error);
      this.existingFileNames = [];
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.addFiles(Array.from(input.files));
      // Automatically start upload after files are selected
      setTimeout(() => this.uploadFiles(), 100);
    }
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files) {
      this.addFiles(Array.from(event.dataTransfer.files));
      // Automatically start upload after files are dropped
      setTimeout(() => this.uploadFiles(), 100);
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
      // Only add files that don't already exist in the list
      if (!this.files.some(f => f.file.name === file.name)) {
        this.files.push({
          file,
          progress: 0,
          confirmed: false // Don't confirm automatically, wait for check
        });
      }
    });
  }

  removeFile(index: number) {
    if (!this.isUploading) {
      this.files.splice(index, 1);
    }
  }

  async uploadFiles() {
    if (this.files.length === 0) return;
    
    // Make sure we have the latest list of existing files
    await this.loadExistingFiles();
    
    this.isUploading = true;
    this.error = null;
    
    // Process each file sequentially
    let completedUploads = 0;
    
    for (const fileObj of this.files) {
      try {
        await this.uploadFile(fileObj);
        completedUploads++;
      } catch (error) {
        console.error('Upload failed for file:', fileObj.file.name, error);
        if (error === 'cancelled') {
          // User cancelled the operation, stop further uploads
          break;
        }
      }
    }
    
    if (completedUploads > 0) {
      this.fileUploaded.emit();
    }
    
    if (completedUploads === this.files.length) {
      setTimeout(() => {
        this.reset();
      }, 500);
    } else {
      this.isUploading = false;
    }
  }

  private async uploadFile(fileObj: FileUpload): Promise<void> {
    try {
      // First check if the file exists
      const exists = await firstValueFrom(
        this.fileService.checkFileExists(fileObj.file.name, this.currentFolderId)
      );
      
      // If file exists, show conflict dialog before uploading
      if (exists) {
        this.currentConflictFile = fileObj;
        
        // Signal to the parent component that we're about to show a conflict dialog
        // This allows the parent to close the upload modal first
        this.showingConflictDialog.emit(true);
        
        // After a small delay to allow the parent to close the modal
        setTimeout(async () => {
          try {
            const dialogResult = await this.showConflictDialog(fileObj);
            if (!dialogResult) {
              this.currentConflictFile = null;
              this.showingConflictDialog.emit(false);
              throw 'cancelled';
            }
            
            // Now process the upload based on the dialog result
            if (fileObj.newName) {
              // Upload with the new name (either from replacement or rename)
              await this.performUpload(fileObj);
            }
            
            this.currentConflictFile = null;
            this.showingConflictDialog.emit(false);
          } catch (error) {
            this.currentConflictFile = null;
            this.showingConflictDialog.emit(false);
            throw error;
          }
        }, 100);
        return;
      }
      
      // If file doesn't exist, proceed with normal upload
      await this.performUpload(fileObj);
    } catch (err) {
      console.error('Error in uploadFile:', err);
      
      // Handle FILE_EXISTS error from the service
      if (err instanceof Error && err.message === 'FILE_EXISTS') {
        console.log('Detected FILE_EXISTS error, showing conflict dialog');
        
        this.currentConflictFile = fileObj;
        // Signal to the parent component that we're about to show a conflict dialog
        this.showingConflictDialog.emit(true);
        
        // After a small delay to allow the parent to close the modal
        setTimeout(async () => {
          try {
            const dialogResult = await this.showConflictDialog(fileObj);
            if (dialogResult) {
              // Try again with the new name or replacement option
              this.currentConflictFile = null;
              this.showingConflictDialog.emit(false);
              
              // Now process the upload based on the dialog result
              await this.performUpload(fileObj);
            } else {
              this.currentConflictFile = null;
              this.showingConflictDialog.emit(false);
              throw 'cancelled';
            }
          } catch (error) {
            this.currentConflictFile = null;
            this.showingConflictDialog.emit(false);
            throw error;
          }
        }, 100);
        return;
      } else {
        // For other errors, update UI and propagate the error
        fileObj.error = 'Upload failed';
        this.error = 'Failed to upload ' + (fileObj.newName || fileObj.file.name) + '. Please try again.';
        throw err;
      }
    }
  }
  
  /**
   * Helper method to perform the actual file upload
   */
  private async performUpload(fileObj: FileUpload): Promise<void> {
    try {
      await firstValueFrom(
        this.fileService.uploadFile(fileObj.file, this.currentFolderId, fileObj.newName)
      );
      
      fileObj.progress = 100;
      console.log(`File ${fileObj.newName || fileObj.file.name} uploaded successfully`);
    } catch (error) {
      console.error('Upload failed:', error);
      fileObj.error = 'Upload failed';
      this.error = 'Failed to upload ' + (fileObj.newName || fileObj.file.name) + '. Please try again.';
      throw error;
    }
  }

  private async showConflictDialog(fileObj: FileUpload): Promise<boolean> {
    console.log('Showing conflict dialog for:', fileObj.file.name);
    
    // Close any existing dialogs
    this.dialog.closeAll();
    
    // Create a dialog that's completely separate from other modal content
    const dialogRef = this.dialog.open(FileConflictDialogComponent, {
      width: '450px',
      data: {
        fileName: fileObj.file.name,
        isMultipleFiles: this.files.length > 1,
        folderId: this.currentFolderId,
        existingFiles: this.existingFileNames
      },
      disableClose: true,
      autoFocus: true,
      panelClass: 'standalone-conflict-dialog', // Use a unique class
    });
    
    // Remove any extra dialog backdrops (sometimes Angular Material creates multiples)
    const backdrops = document.querySelectorAll('.cdk-overlay-backdrop');
    if (backdrops.length > 1) {
      for (let i = 1; i < backdrops.length; i++) {
        backdrops[i].remove();
      }
    }

    const result = await firstValueFrom(dialogRef.afterClosed());
    console.log('Dialog result:', result);
    
    if (!result) {
      // Dialog was closed without a result - treat as cancel
      return false;
    }

    switch (result.action) {
      case 'replace':
        // Set newName to the same name to indicate explicit replacement
        fileObj.newName = fileObj.file.name;
        return true;
      case 'rename':
        if (result.newName) {
          fileObj.newName = result.newName;
          // Add the new name to existing files to prevent duplicates in subsequent dialogs
          this.existingFileNames.push(result.newName);
          return true;
        }
        return false;
      case 'skip':
        return false;
      case 'cancel':
        return false;
      default:
        return false;
    }
  }

  getProgressWidth(file: FileUpload): string {
    return `${file.progress}%`;
  }

  reset() {
    this.files = [];
    this.error = null;
    this.isUploading = false;
    this.loadExistingFiles(); // Refresh the file list
  }
}
