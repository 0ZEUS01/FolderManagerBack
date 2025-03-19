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
import { ClickOutsideDirective } from '../../directives/click-outside.directive';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ClickOutsideDirective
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
  username: string = '';
  folderHistory: number[] = []; // Store folder navigation history
  currentHistoryIndex: number = -1; // Track current position in history
  isDragging = false;
  showCreateFolderModal = false;
  showFileUploadModal = false;
  newFolderName = '';
  activeFileMenu: number | null = null;
  activeFolderMenu: number | null = null;
  showEditFolderModal = false;
  editingFolder: FolderDTO | null = null;
  editingFolderName = '';
  loading = false;
  showEditFileModal = false;
  editingFile: FileDTO | null = null;
  editingFileName = '';
  viewMode: 'grid' | 'list' = 'grid';

  constructor(
    private folderService: FolderService,
    private fileService: FileService,
    public router: Router,
    private authService: AuthService,
    private accessHistoryService: AccessHistoryService
  ) {}

  ngOnInit(): void {
    this.loadInitialContents();
    this.loadUsername();
  }

  loadInitialContents(): void {
    this.loading = true;
    this.currentFolder = null;
    
    Promise.all([
      this.loadRootFolders(),
      this.loadRootFiles(),
      this.loadRecentAccess()
    ]).finally(() => {
      this.loading = false;
    });
  }

  loadRootFolders(): Promise<void> {
    return this.folderService.getRootFolders().toPromise()
      .then(folders => {
        this.rootFolders = folders || [];
      });
  }

  loadRootFiles(): Promise<void> {
    return this.fileService.getFiles(null).toPromise()
      .then(files => {
        this.currentFolderContents = {
          folders: [],  // Don't include root folders here since they're shown in sidebar
          files: files || []
        };
      });
  }

  loadRecentAccess(): Promise<void> {
    return this.accessHistoryService.getRecentAccess().toPromise()
      .then(items => {
        if (items) {
          this.recentAccess = items;
          this.recentFolders = items.filter(item => item.type === 'FOLDER');
          this.recentFiles = items.filter(item => item.type === 'FILE');
        } else {
          this.recentAccess = [];
          this.recentFolders = [];
          this.recentFiles = [];
      }
    });
  }

  loadUsername(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.username = user.username;
    } else {
      this.username = 'User';
    }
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
    this.loading = true;
    
    if (folderId === null) {
      this.currentFolder = null;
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
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error loading folder contents:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
        this.currentFolderContents = { folders: [], files: [] };
        this.loading = false;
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

  downloadFile(file: FileDTO, event: Event): void {
    event.stopPropagation();
    
    // Check permission
    if (!(file.permissions?.canRead)) {
      this.showToast('You do not have permission to download this file.', 'error');
      return;
    }
    
    this.accessHistoryService.recordFileAccess(file.id, 'FILE_DOWNLOAD').subscribe({
      next: () => {
        this.fileService.downloadFile(file.id).subscribe({
          next: (blob) => {
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = file.name;
            link.click();
            window.URL.revokeObjectURL(url);
            this.showToast(`File "${file.name}" downloaded successfully.`, 'success');
          },
          error: (error) => {
            console.error('Error downloading file:', error);
            if (error.status === 401) {
              this.authService.logout();
            } else if (error.status === 404) {
              this.showToast(`File "${file.name}" is no longer available on the server.`, 'error');
            } else {
              this.showToast('Error downloading file. Please try again.', 'error');
            }
          }
        });
      }
    });
  }

  deleteFile(file: FileDTO, event: Event): void {
    event.stopPropagation();
    
    // Check permission
    if (!(file.permissions?.canDelete)) {
      this.showToast('You do not have permission to delete this file.', 'error');
      return;
    }
    
    if (confirm(`Are you sure you want to delete ${file.name}?`)) {
      this.fileService.deleteFile(file.id).subscribe({
        next: () => {
          if (this.currentFolder) {
            this.loadFolderContents(this.currentFolder.id);
          } else {
            this.loadInitialContents();
          }
          this.showToast(`File "${file.name}" deleted successfully.`, 'success');
        },
        error: (error) => {
          console.error('Error deleting file:', error);
          if (error.status === 401) {
            this.authService.logout();
          } else {
            this.showToast('Error deleting file. Please try again.', 'error');
          }
        }
      });
    }
    this.activeFileMenu = null;
  }

  onFileUploaded(): void {
    if (this.selectedFolderId !== null) {
      this.loadFolderContents(this.selectedFolderId);
    } else {
      this.loadInitialContents();
    }
  }

  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  navigateToProfile(): void {
    this.showUserMenu = false;
    this.router.navigate(['/profile']);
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
    if (!name || name.trim() === '') {
      return;
    }
    
    // If we're in a folder, check if we have create permission
    if (this.currentFolder && !(this.currentFolder.permissions?.canCreate)) {
      this.showToast('You do not have permission to create folders here.', 'error');
      return;
    }
    
    this.folderService.createFolder(name.trim(), this.currentFolder?.id || null).subscribe({
      next: (folder) => {
        this.showCreateFolderModal = false;
        this.newFolderName = '';
        if (this.currentFolder) {
          this.loadFolderContents(this.currentFolder.id);
        } else {
          this.loadRootFolders();
        }
        this.showToast(`Folder "${folder.name}" created successfully.`, 'success');
      },
      error: (error) => {
        console.error('Error creating folder:', error);
        this.showToast('Error creating folder. Please try again.', 'error');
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

  toggleFileMenu(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    // Log permissions for debugging
    console.log(`File: ${file.name}, Permissions:`, file.permissions);
    
    // Make sure permissions are properly initialized if they're undefined
    if (!file.permissions) {
      file.permissions = {
        canRead: true,
        canUpdate: true,
        canDelete: true,
        canCreate: true,
        isUserSpecific: false
      };
    }
    
    this.activeFileMenu = this.activeFileMenu === file.id ? null : file.id;
    this.activeFolderMenu = null; // Close any open folder menu
  }

  toggleFolderMenu(folder: FolderDTO | RecentAccessDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    // Log permissions for debugging
    if ('permissions' in folder) {
      console.log(`Folder: ${folder.name}, Permissions:`, folder.permissions);
      
      // Make sure permissions are properly initialized if they're undefined
      if (!folder.permissions) {
        folder.permissions = {
          canRead: true,
          canUpdate: true,
          canDelete: true,
          canCreate: true,
          isUserSpecific: false
        };
      }
    }
    
    const folderId = 'folderId' in folder ? folder.folderId : folder.id;
    if (typeof folderId === 'number') {
      this.activeFolderMenu = this.activeFolderMenu === folderId ? null : folderId;
      this.activeFileMenu = null; // Close any open file menu
    }
  }

  showEditFolderDialog(folder: FolderDTO | RecentAccessDTO, event: Event): void {
    event.stopPropagation();
    if ('folderId' in folder) {
      // For RecentAccessDTO, first get the actual folder
      const folderId = folder.folderId;
      if (typeof folderId === 'number') {
        this.folderService.getFolder(folderId).subscribe(actualFolder => {
          this.editingFolder = actualFolder;
          this.editingFolderName = actualFolder.name;
          this.showEditFolderModal = true;
          this.activeFolderMenu = null;
        });
      }
    } else {
      // We know it's a FolderDTO at this point
      this.editingFolder = folder as FolderDTO;
      this.editingFolderName = folder.name;
      this.showEditFolderModal = true;
      this.activeFolderMenu = null;
    }
  }

  updateFolder(): void {
    if (!this.editingFolder || !this.editingFolderName.trim()) return;

    // Check permission
    if (!(this.editingFolder.permissions?.canUpdate)) {
      this.showToast('You do not have permission to rename this folder.', 'error');
      this.showEditFolderModal = false;
      return;
    }

    this.folderService.updateFolder(this.editingFolder.id, this.editingFolderName.trim()).subscribe({
      next: () => {
        this.showEditFolderModal = false;
        this.editingFolder = null;
        this.editingFolderName = '';
        
        // Refresh the current view
        if (this.currentFolder) {
          this.loadFolderContents(this.currentFolder.id);
        } else {
          this.loadInitialContents();
        }
        this.loadRootFolders();
      },
      error: (error) => {
        console.error('Error updating folder:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  deleteFolder(folder: FolderDTO, event: Event): void {
    event.stopPropagation();
    
    // Check permission
    if (!(folder.permissions?.canDelete)) {
      this.showToast('You do not have permission to delete this folder.', 'error');
      return;
    }
    
    if (confirm(`Are you sure you want to delete "${folder.name}" and all its contents?`)) {
      this.folderService.deleteFolder(folder.id).subscribe({
        next: () => {
          if (this.currentFolder && this.currentFolder.id === folder.id) {
            this.navigateToPreviousFolder();
          } else if (this.currentFolder) {
            this.loadFolderContents(this.currentFolder.id);
          } else {
            this.loadRootFolders();
          }
          this.showToast(`Folder "${folder.name}" deleted successfully.`, 'success');
        },
        error: (error) => {
          console.error('Error deleting folder:', error);
          this.showToast('Error deleting folder. Please try again.', 'error');
        }
      });
    }
    this.activeFolderMenu = null;
  }

  openFolder(folder: FolderDTO | RecentAccessDTO) {
    if ('folderId' in folder) {
      // Handle RecentAccessDTO
      this.loadFolderContents(folder.folderId as number);
    } else {
      // Handle FolderDTO
      this.loadFolderContents(folder.id);
    }
  }

  getFileIcon(file: FileDTO): string {
    const extension = file.name.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        return 'fa-file-pdf';
      case 'doc':
      case 'docx':
        return 'fa-file-word';
      case 'xls':
      case 'xlsx':
        return 'fa-file-excel';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return 'fa-file-image';
      default:
        return 'fa-file';
    }
  }

  showEditFileDialog(file: FileDTO, event: Event): void {
    event.stopPropagation();
    this.editingFile = file;
    // Get the name without extension
    const nameWithoutExtension = file.name.slice(0, file.name.lastIndexOf('.'));
    this.editingFileName = nameWithoutExtension;
    this.showEditFileModal = true;
  }

  updateFile(): void {
    if (!this.editingFile || !this.editingFileName.trim()) {
      return;
    }

    // Check permission
    if (!(this.editingFile.permissions?.canUpdate)) {
      this.showToast('You do not have permission to rename this file.', 'error');
      this.showEditFileModal = false;
      return;
    }

    // Get the original file extension
    const originalExtension = this.editingFile.name.split('.').pop()?.toLowerCase();
    
    // Combine the new name with the original extension
    const newFileName = `${this.editingFileName.trim()}.${originalExtension}`;

    this.fileService.updateFile(this.editingFile.id, newFileName).subscribe({
      next: () => {
        this.showEditFileModal = false;
        this.editingFile = null;
        this.editingFileName = '';
        this.loadFolderContents(this.selectedFolderId, false);
      },
      error: (error) => {
        console.error('Error updating file:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  closeMenus(): void {
    this.activeFileMenu = null;
    this.activeFolderMenu = null;
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
  }

  // Toast notification system
  toast = { message: '', type: '', show: false };

  showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    this.toast = { message, type, show: true };
    setTimeout(() => {
      this.toast.show = false;
    }, 5000);
  }

  navigateToPreviousFolder(): void {
    if (this.currentFolder && this.currentFolder.parentFolder) {
      // Navigate to parent folder
      this.loadFolderContents(this.currentFolder.parentFolder.id);
    } else {
      // Navigate to root
      this.currentFolder = null;
      this.selectedFolderId = null;
      this.loadInitialContents();
    }
  }
}

