import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FolderService, FolderContents } from '../../services/folder.service';
import { FileService } from '../../services/file.service';
import { AccessHistoryService, RecentAccessDTO } from '../../services/access-history.service';
import { FolderDTO } from '../../models/folder.dto';
import { FileDTO } from '../../models/file.dto';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ]
})
export class DashboardComponent implements OnInit {
  rootFolders: FolderDTO[] = [];
  currentFolder: FolderDTO | null = null;
  currentFolderContents: { folders: FolderDTO[], files: FileDTO[] } = { folders: [], files: [] };
  recentAccess: RecentAccessDTO[] = [];
  recentFolders: RecentAccessDTO[] = [];
  recentFiles: RecentAccessDTO[] = [];
  selectedFolderId: number | null = null;
  breadcrumb: FolderDTO[] = [];
  showUserMenu = false;
  folderHistory: number[] = []; // Store folder navigation history
  currentHistoryIndex: number = -1; // Track current position in history
  isDragging = false;
  showCreateFolderModal = false;
  showFileUploadModal = false;
  newFolderName = '';

  constructor(
    private folderService: FolderService,
    private fileService: FileService,
    private router: Router,
    private authService: AuthService,
    private accessHistoryService: AccessHistoryService
  ) {}

  ngOnInit(): void {
    this.loadRootFolders();
    this.loadInitialContents();
    this.loadRecentAccess();
  }

  loadRootFolders(): void {
    this.folderService.getRootFolders().subscribe({
      next: (folders: FolderDTO[]) => {
        this.rootFolders = folders;
      },
      error: (error: any) => {
        console.error('Error loading root folders:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  loadInitialContents(): void {
    this.selectedFolderId = null;
    this.currentFolder = null;
    this.breadcrumb = [];

    // First load root folders
    this.folderService.getRootFolders().subscribe({
      next: (folders: FolderDTO[]) => {
        this.rootFolders = folders;
        
        // Then load root files
        this.fileService.getFilesByFolder(null).subscribe({
          next: (files: FileDTO[]) => {
            this.currentFolderContents = {
              folders: this.rootFolders,
              files: files
            };
          },
          error: (error: any) => {
            console.error('Error loading root files:', error);
            if (error.status === 401) {
              this.authService.logout();
            }
          }
        });
      },
      error: (error: any) => {
        console.error('Error loading root folders:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  loadRecentAccess(): void {
    this.accessHistoryService.getRecentAccess().subscribe({
      next: (items: RecentAccessDTO[]) => {
        this.recentAccess = items;
        this.recentFolders = items.filter(item => item.type === 'FOLDER');
        this.recentFiles = items.filter(item => item.type === 'FILE');
      },
      error: (error: any) => {
        console.error('Error loading recent access:', error);
      }
    });
  }

  loadFolderContents(folderId: number | null, addToHistory: boolean = true): void {
    if (folderId !== null && addToHistory) {
      // Remove any forward history when navigating to a new location
      this.folderHistory = this.folderHistory.slice(0, this.currentHistoryIndex + 1);
      this.folderHistory.push(folderId);
      this.currentHistoryIndex = this.folderHistory.length - 1;
    } else if (folderId === null && addToHistory) {
      this.folderHistory = [];
      this.currentHistoryIndex = -1;
    }
    
    this.selectedFolderId = folderId;
    this.currentFolder = null;
    
    if (folderId === null) {
      this.loadInitialContents();
      return;
    }

    this.folderService.getFolderContents(folderId).subscribe({
      next: (contents: FolderContents) => {
        this.currentFolderContents = {
          folders: contents.folders,
          files: contents.files
        };
        this.currentFolder = contents.currentFolder;
        this.loadBreadcrumb(folderId);
      },
      error: (error: any) => {
        console.error('Error loading folder contents:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
        this.currentFolderContents = { folders: [], files: [] };
      }
    });
  }

  goBack(): void {
    if (this.canGoBack()) {
      this.currentHistoryIndex--;
      const previousFolderId = this.currentHistoryIndex >= 0 ? this.folderHistory[this.currentHistoryIndex] : null;
      this.loadFolderContents(previousFolderId, false);
    }
  }

  goForward(): void {
    if (this.canGoForward()) {
      this.currentHistoryIndex++;
      const nextFolderId = this.folderHistory[this.currentHistoryIndex];
      this.loadFolderContents(nextFolderId, false);
    }
  }

  canGoBack(): boolean {
    return this.currentHistoryIndex > -1;
  }

  canGoForward(): boolean {
    return this.currentHistoryIndex < this.folderHistory.length - 1;
  }

  loadBreadcrumb(folderId: number): void {
    this.folderService.getFolderPath(folderId).subscribe({
      next: (path: FolderDTO[]) => {
        this.breadcrumb = path;
      },
      error: (error: any) => {
        console.error('Error loading breadcrumb:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  downloadFile(fileId: number): void {
    this.accessHistoryService.recordFileAccess(fileId, 'FILE_DOWNLOAD').subscribe({
      next: () => {
        this.fileService.downloadFile(fileId).subscribe({
          next: (response: any) => {
            const blob = new Blob([response], { type: 'application/octet-stream' });
        const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const file = this.currentFolderContents.files.find(f => f.id === fileId);
            link.download = file?.name || 'file';
            link.click();
        window.URL.revokeObjectURL(url);
            this.loadRecentAccess(); // Refresh recent items
          },
          error: (error: any) => {
            console.error('Error downloading file:', error);
            if (error.status === 401) {
              this.authService.logout();
            }
          }
        });
      },
      error: (error) => {
        console.error('Error recording file access:', error);
        // Still try to download even if recording fails
        this.fileService.downloadFile(fileId).subscribe({
          next: (response: any) => {
            const blob = new Blob([response], { type: 'application/octet-stream' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const file = this.currentFolderContents.files.find(f => f.id === fileId);
            link.download = file?.name || 'file';
            link.click();
            window.URL.revokeObjectURL(url);
          },
          error: (error: any) => {
        console.error('Error downloading file:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
          }
        });
      }
    });
  }

  deleteFile(fileId: number): void {
    if (confirm('Are you sure you want to delete this file?')) {
      this.fileService.deleteFile(fileId).subscribe({
        next: () => {
          if (this.selectedFolderId !== null) {
            this.loadFolderContents(this.selectedFolderId);
          } else {
            this.loadInitialContents();
          }
        },
        error: (error: any) => {
          console.error('Error deleting file:', error);
          if (error.status === 401) {
            this.authService.logout();
          }
        }
      });
    }
  }

  onFileUploaded(): void {
    if (this.selectedFolderId !== null) {
      this.loadFolderContents(this.selectedFolderId);
    } else {
      this.loadInitialContents();
    }
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  navigateToProfile(): void {
    this.showUserMenu = false;
    // Implement profile navigation
  }

  logout(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }

  onFolderClick(folder: FolderDTO): void {
    this.accessHistoryService.recordFolderAccess(folder.id).subscribe({
      next: () => {
        this.loadFolderContents(folder.id, true);
        this.loadRecentAccess(); // Refresh recent items
      },
      error: (error) => {
        console.error('Error recording folder access:', error);
        this.loadFolderContents(folder.id, true); // Still load contents even if recording fails
      }
    });
  }

  onFileDeleted(): void {
    if (this.selectedFolderId !== null) {
      this.loadFolderContents(this.selectedFolderId);
    } else {
      this.loadInitialContents();
    }
  }

  onRecentItemClick(item: RecentAccessDTO): void {
    if (item.type === 'FOLDER') {
      this.accessHistoryService.recordFolderAccess(item.itemId).subscribe({
        next: () => {
          this.loadFolderContents(item.itemId, true);
          this.loadRecentAccess(); // Refresh recent items
        },
        error: (error) => {
          console.error('Error recording folder access:', error);
          this.loadFolderContents(item.itemId, true); // Still load contents even if recording fails
        }
      });
    } else {
      this.accessHistoryService.recordFileAccess(item.itemId, 'FILE_OPEN').subscribe({
        next: () => {
          this.fileService.downloadFile(item.itemId).subscribe({
            next: (response: any) => {
              const blob = new Blob([response], { type: 'application/octet-stream' });
              const url = window.URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = item.name;
              link.click();
              window.URL.revokeObjectURL(url);
              this.loadRecentAccess(); // Refresh recent items
            },
            error: (error: any) => {
              console.error('Error downloading file:', error);
            }
          });
        },
        error: (error) => {
          console.error('Error recording file access:', error);
          // Still try to download even if recording fails
          this.fileService.downloadFile(item.itemId).subscribe({
            next: (response: any) => {
              const blob = new Blob([response], { type: 'application/octet-stream' });
              const url = window.URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = item.name;
              link.click();
              window.URL.revokeObjectURL(url);
            },
            error: (error: any) => {
              console.error('Error downloading file:', error);
            }
          });
        }
      });
    }
  }

  showCreateFolderDialog(): void {
    this.showCreateFolderModal = true;
  }

  showFileUploadDialog(): void {
    this.showFileUploadModal = true;
  }

  createFolder(name: string): void {
    if (!name.trim()) return;

    const parentId = this.currentFolder?.id || null;
    
    this.folderService.createFolder(name, parentId).subscribe({
      next: () => {
        this.showCreateFolderModal = false;
        this.newFolderName = '';
        
        // If we're creating a root folder, reload root folders and initial contents
        if (!parentId) {
          this.loadRootFolders();
          this.loadInitialContents();
        } else {
          // If we're creating a subfolder, reload current folder contents
          this.loadFolderContents(parentId);
        }
      },
      error: (error) => {
        console.error('Error creating folder:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFiles(Array.from(files));
    }
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFiles(Array.from(input.files));
      input.value = ''; // Reset input after upload
    }
  }

  uploadFiles(files: File[]): void {
    if (!this.currentFolder) {
      console.error('No folder selected for file upload');
      return;
    }

    const uploadPromises = files.map(file => {
      return new Promise<void>((resolve, reject) => {
        this.fileService.uploadFile(file, this.currentFolder!.id).subscribe({
          next: () => resolve(),
          error: (error) => {
            console.error('Error uploading file:', error);
            let errorMessage = 'Failed to upload file';
            
            if (error.status === 413 || 
                (error.error && error.error.message && 
                 error.error.message.includes('Maximum upload size exceeded'))) {
              errorMessage = 'File is too large. Maximum size is 100MB.';
            } else if (error.status === 500) {
              errorMessage = 'Server error occurred while uploading file.';
            }
            
            reject(errorMessage);
          }
        });
      });
    });

    Promise.all(uploadPromises)
      .then(() => {
        this.showFileUploadModal = false; // Close modal after successful upload
        // Refresh both root folders and current folder contents
        if (this.currentFolder) {
          this.loadFolderContents(this.currentFolder.id);
        } else {
          this.loadInitialContents();
        }
        this.loadRootFolders(); // Refresh sidebar
        this.loadRecentAccess(); // Refresh recent items
      })
      .catch((error) => {
        if (error.status === 401) {
          this.authService.logout();
        } else {
          // Show error message to user
          console.error('Upload failed:', error);
          alert(error);
        }
      });
  }
}

