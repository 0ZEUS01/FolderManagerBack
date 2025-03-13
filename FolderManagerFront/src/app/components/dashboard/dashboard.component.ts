import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
    CommonModule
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

  loadFolderContents(folderId: number | null): void {
    if (folderId !== null) {
      this.folderHistory.push(folderId); // Add current folder to history
    } else {
      this.folderHistory = []; // Clear history when going to root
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
    if (this.folderHistory.length > 0) {
      this.folderHistory.pop(); // Remove current folder
      const previousFolderId = this.folderHistory.length > 0 ? this.folderHistory[this.folderHistory.length - 1] : null;
      this.loadFolderContents(previousFolderId);
    } else {
      this.loadInitialContents();
    }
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
        this.loadFolderContents(folder.id);
        this.loadRecentAccess(); // Refresh recent items
      },
      error: (error) => {
        console.error('Error recording folder access:', error);
        this.loadFolderContents(folder.id); // Still load contents even if recording fails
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
          this.loadFolderContents(item.itemId);
          this.loadRecentAccess(); // Refresh recent items
        },
        error: (error) => {
          console.error('Error recording folder access:', error);
          this.loadFolderContents(item.itemId); // Still load contents even if recording fails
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
}
