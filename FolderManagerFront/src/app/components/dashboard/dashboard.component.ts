import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FolderService, Folder } from '../../services/folder.service';
import { FileService, FileMetadata } from '../../services/file.service';
import { ModalComponent } from '../modal/modal.component';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { FolderCreateComponent } from '../folder-create/folder-create.component';
import { FileSizePipe } from '../../pipes/file-size.pipe';

interface BreadcrumbItem {
  id: number | null;
  name: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  imports: [
    CommonModule,
    ModalComponent,
    FileUploadComponent,
    FolderCreateComponent,
    FileSizePipe
  ],
  standalone: true
})
export class DashboardComponent implements OnInit {
  currentFolderId: number | null = null;
  folders: Folder[] = [];
  files: FileMetadata[] = [];
  breadcrumbs: BreadcrumbItem[] = [{ id: null, name: 'My Drive' }];
  isLoading = true;
  showUploadModal = false;
  showCreateFolderModal = false;
  error: string | null = null;

  constructor(
    private folderService: FolderService,
    private fileService: FileService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.currentFolderId = params['folderId'] ? Number(params['folderId']) : null;
      this.loadCurrentFolder();
    });
  }

  loadCurrentFolder() {
    this.isLoading = true;
    this.error = null;

    this.folderService.getFolderContents(this.currentFolderId)
      .subscribe({
        next: (data) => {
          this.folders = data.folders;
          this.files = data.files;
          this.updateBreadcrumbs();
        },
        error: (err) => {
          console.error('Error loading folder contents:', err);
          this.error = 'Failed to load folder contents. Please try again.';
        },
        complete: () => {
          this.isLoading = false;
        }
      });
  }

  updateBreadcrumbs() {
    if (!this.currentFolderId) {
      this.breadcrumbs = [{ id: null, name: 'My Drive' }];
      return;
    }

    this.folderService.getFolderPath(this.currentFolderId)
      .subscribe({
        next: (folders) => {
          this.breadcrumbs = [
            { id: null, name: 'My Drive' },
            ...folders.map(f => ({ id: f.id, name: f.name }))
          ];
        },
        error: (err) => {
          console.error('Error loading breadcrumbs:', err);
        }
      });
  }

  navigateToFolder(folderId: number | null) {
    if (folderId) {
      this.router.navigate(['/dashboard', folderId]);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  onFileUploadComplete() {
    this.showUploadModal = false;
    this.loadCurrentFolder();
  }

  onFolderCreated() {
    this.showCreateFolderModal = false;
    this.loadCurrentFolder();
  }

  deleteFile(fileId: number) {
    if (confirm('Are you sure you want to delete this file?')) {
      this.fileService.deleteFile(fileId)
        .subscribe({
          next: () => {
            this.loadCurrentFolder();
          },
          error: (err) => {
            console.error('Error deleting file:', err);
            this.error = 'Failed to delete file. Please try again.';
          }
        });
    }
  }

  deleteFolder(folderId: number) {
    if (confirm('Are you sure you want to delete this folder and all its contents?')) {
      this.folderService.deleteFolder(folderId)
        .subscribe({
          next: () => {
            this.loadCurrentFolder();
          },
          error: (err) => {
            console.error('Error deleting folder:', err);
            this.error = 'Failed to delete folder. Please try again.';
          }
        });
    }
  }
}
