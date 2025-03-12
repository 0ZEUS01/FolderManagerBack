import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FolderService, FolderContents } from '../../services/folder.service';
import { FileService } from '../../services/file.service';
import { FolderDTO } from '../../shared/models/folder.dto';
import { FileDTO } from '../../shared/models/file.dto';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FileUploadComponent
  ]
})
export class DashboardComponent implements OnInit {
  rootFolders: FolderDTO[] = [];
  rootFiles: FileDTO[] = [];
  currentFolderContents: FolderContents | null = null;
  selectedFolderId: number | null = null;
  breadcrumb: FolderDTO[] = [];
  showUserMenu = false;

  constructor(
    private folderService: FolderService,
    private fileService: FileService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadRootFolders();
    this.loadRootFiles();
  }

  loadRootFolders() {
    this.folderService.getFoldersByParent(null).subscribe({
      next: (folders) => {
        this.rootFolders = folders;
      },
      error: (error) => {
        console.error('Error loading root folders:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  loadRootFiles() {
    this.fileService.getFilesByFolder(null).subscribe({
      next: (files) => {
        this.rootFiles = files;
      },
      error: (error) => {
        console.error('Error loading root files:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  loadFolderContents(folderId: number | null) {
    this.selectedFolderId = folderId;
    
    if (folderId === null) {
      this.currentFolderContents = null;
      this.breadcrumb = [];
      return;
    }

    this.folderService.getFolderContents(folderId).subscribe({
      next: (contents) => {
        this.currentFolderContents = contents;
        this.loadBreadcrumb(folderId);
      },
      error: (error) => {
        console.error('Error loading folder contents:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  loadBreadcrumb(folderId: number) {
    this.folderService.getFolderPath(folderId).subscribe({
      next: (path) => {
        this.breadcrumb = path;
      },
      error: (error) => {
        console.error('Error loading breadcrumb:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  downloadFile(file: FileDTO) {
    this.fileService.downloadFile(file.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Error downloading file:', error);
        if (error.status === 401) {
          this.authService.logout();
        }
      }
    });
  }

  deleteFile(file: FileDTO) {
    if (confirm(`Are you sure you want to delete ${file.name}?`)) {
      this.fileService.deleteFile(file.id).subscribe({
        next: () => {
          if (this.selectedFolderId !== null) {
            this.loadFolderContents(this.selectedFolderId);
          } else {
            this.loadRootFiles(); // Reload root files if we're in root view
          }
        },
        error: (error) => {
          console.error('Error deleting file:', error);
          if (error.status === 401) {
            this.authService.logout();
          }
        }
      });
    }
  }

  onFileUploaded() {
    if (this.selectedFolderId !== null) {
      this.loadFolderContents(this.selectedFolderId);
    } else {
      this.loadRootFiles(); // Reload root files if we're in root view
    }
  }

  toggleUserMenu() {
    this.showUserMenu = !this.showUserMenu;
  }

  navigateToProfile() {
    this.showUserMenu = false;
    // Implement profile navigation
  }

  logout() {
    this.showUserMenu = false;
    this.authService.logout();
  }
}
