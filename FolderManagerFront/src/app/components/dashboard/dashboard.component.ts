import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FolderService, FolderContents, FolderPermissions, UserPermission } from '../../services/folder.service';
import { FileService } from '../../services/file.service';
import { AccessHistoryService, RecentAccessDTO } from '../../services/access-history.service';
import { FolderDTO } from '../../models/folder.dto';
import { FileDTO } from '../../models/file.dto';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';
import { ToastService } from '../../services/toast.service';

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
  isAdmin: boolean = false;
  users: User[] = [];
  selectedUsers: { userId: number, canRead: boolean, canUpdate: boolean, canDelete: boolean, canCreate: boolean }[] = [];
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
  
  // Properties for drag and drop functionality
  draggedFolder: FolderDTO | null = null;
  dragOverFolder: FolderDTO | null = null;
  dragSource: 'sidebar' | 'content' | null = null;
  dragTarget: 'sidebar' | 'content' | null = null;
  folderPositions: Map<number, number> = new Map(); // Maps folder IDs to positions
  
  // New properties for permissions management
  showManagePermissionsModal = false;
  permissionsFolder: FolderDTO | null = null;
  folderPermissions: Array<{
    userId: number;
    username: string;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCreate: boolean;
  }> = [];
  userSearchText = '';
  activePermTab: 'current' | 'add' = 'current';
  showEditPermissionModal = false;
  editingPermission: any = null;

  constructor(
    private folderService: FolderService,
    private fileService: FileService,
    public router: Router,
    private authService: AuthService,
    private accessHistoryService: AccessHistoryService,
    private userService: UserService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.loadInitialContents();
    this.loadUsername();
    this.loadUsers();
    this.initializeFolderPositions();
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
      this.isAdmin = user.isAdmin || false;
    } else {
      this.username = 'User';
      this.isAdmin = false;
    }
  }

  loadUsers(): void {
    if (this.isAdmin) {
      this.userService.getAllUsers().subscribe({
        next: (users) => {
          this.users = users;
        },
        error: (error) => {
          console.error('Error loading users:', error);
        }
      });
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

  downloadFile(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    if (!this.isAdmin && !(file.permissions?.canRead)) {
      this.toastService.showError('You do not have permission to download this file');
      return;
    }
    
    this.fileService.downloadFile(file.id || 0).subscribe({
      next: (blob) => {
        // Create a URL for the blob
        const url = window.URL.createObjectURL(blob);
        
        // Create an anchor element and set its href to the blob URL
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name; // Set the file name
        
        // Append the anchor to the body, click it, and then remove it
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        this.closeMenus();
        this.toastService.showSuccess(`File "${file.name}" downloaded successfully`);
      },
      error: (error) => {
        console.error('Error downloading file:', error);
        if (error.status === 404) {
          this.toastService.showError(`File "${file.name}" is no longer available on the server`);
        } else {
          this.toastService.showError('Error downloading file. Please try again');
        }
      }
    });
  }

  deleteFile(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    if (!this.isAdmin && !(file.permissions?.canDelete)) {
      this.toastService.showError('You do not have permission to delete this file');
      return;
    }
    
    if (confirm(`Are you sure you want to delete the file "${file.name}"?`)) {
      this.fileService.deleteFile(file.id || 0).subscribe({
        next: () => {
          console.log('File deleted successfully');
          
          // Remove from current folder contents
          this.currentFolderContents.files = this.currentFolderContents.files.filter(f => f.id !== file.id);
          
          this.closeMenus();
          this.toastService.showSuccess('File deleted successfully');
        },
        error: (error) => {
          console.error('Error deleting file:', error);
          this.toastService.showError('Failed to delete file');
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
    this.newFolderName = '';
    this.selectedUsers = [];
  }

  showFileUploadDialog(): void {
    this.showFileUploadModal = true;
  }

  createFolder(name: string): void {
    if (!name || name.trim() === '') {
      return;
    }

    const parentId = this.currentFolder ? this.currentFolder.id : null;
    
    this.folderService.createFolder(name, parentId).subscribe({
      next: (createdFolder) => {
        this.showCreateFolderModal = false;
        this.newFolderName = '';
        
        // Set user permissions if there are any selected
        if (this.isAdmin && this.selectedUsers.length > 0) {
          // Assuming you have a method to set permissions in your service
          this.setFolderPermissions(createdFolder.id);
        }
        
        if (parentId) {
          this.loadFolderContents(parentId);
        } else {
          this.loadRootFolders();
        }

        this.selectedUsers = [];
      },
      error: (error) => {
        console.error('Error creating folder:', error);
      }
    });
  }

  setFolderPermissions(folderId: number): void {
    // This is a placeholder - you would need to implement a service method to set permissions
    // For each user in selectedUsers, create a permission record
    this.selectedUsers.forEach(user => {
      this.folderService.setUserPermission(folderId, user.userId, {
        canRead: user.canRead,
        canUpdate: user.canUpdate,
        canDelete: user.canDelete,
        canCreate: user.canCreate
      }).subscribe({
        next: () => {
          console.log(`Permissions set for user ${user.userId} on folder ${folderId}`);
        },
        error: (error) => {
          console.error(`Error setting permissions for user ${user.userId}:`, error);
        }
      });
    });
  }

  // Add user to permissions list
  toggleUserSelection(userId: number): void {
    const index = this.selectedUsers.findIndex(u => u.userId === userId);
    
    if (index === -1) {
      // If user is not selected, add with all permissions set
      this.selectedUsers.push({
        userId: userId,
        canRead: true,
        canCreate: true,
        canUpdate: true,
        canDelete: true
      });
    } else {
      // If user is already selected, remove them
      this.selectedUsers.splice(index, 1);
    }
  }

  // Check if a user is selected
  isUserSelected(userId: number): boolean {
    return this.selectedUsers.some(u => u.userId === userId);
  }

  // Toggle a specific permission for a user
  togglePermission(userId: number, permission: 'canRead' | 'canCreate' | 'canUpdate' | 'canDelete'): void {
    const userPermission = this.selectedUsers.find(u => u.userId === userId);
    
    if (userPermission) {
      // Toggle the permission
      userPermission[permission] = !userPermission[permission];
      
      // If read is unchecked, uncheck all other permissions
      if (permission === 'canRead' && !userPermission.canRead) {
        userPermission.canCreate = false;
        userPermission.canUpdate = false;
        userPermission.canDelete = false;
      }
      
      // If any other permission is checked, ensure read is checked
      if (permission !== 'canRead' && userPermission[permission]) {
        userPermission.canRead = true;
      }
    }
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
    if (!this.editingFolder || (!this.isAdmin && !(this.editingFolder.permissions?.canUpdate))) {
      this.toastService.showError('You do not have permission to update this folder');
      this.showEditFolderModal = false;
      return;
    }

    // Update the folder name
    this.folderService.updateFolder(this.editingFolder.id || 0, this.editingFolder.name).subscribe({
      next: (updatedFolder) => {
        console.log('Folder updated:', updatedFolder);
        this.showEditFolderModal = false;
        
        // Update the folder in the folders list
        if (this.currentFolder?.id === updatedFolder.id) {
          this.currentFolder = updatedFolder;
        }
        
        if (this.currentFolder === null) {
          // Update in root folders
          const index = this.rootFolders.findIndex(f => f.id === updatedFolder.id);
          if (index !== -1) {
            this.rootFolders[index] = updatedFolder;
          }
        } else {
          // Update in current folder contents
          const index = this.currentFolderContents.folders.findIndex(f => f.id === updatedFolder.id);
          if (index !== -1) {
            this.currentFolderContents.folders[index] = updatedFolder;
          }
        }
        
        // Update breadcrumb if the folder is in it
        const breadcrumbIndex = this.breadcrumb.findIndex(f => f.id === updatedFolder.id);
        if (breadcrumbIndex !== -1) {
          this.breadcrumb[breadcrumbIndex] = updatedFolder;
        }
        
        this.toastService.showSuccess('Folder renamed successfully');
      },
      error: (error) => {
        console.error('Error updating folder:', error);
        this.toastService.showError('Failed to rename folder');
      }
    });
  }

  deleteFolder(folder: FolderDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    if (!this.isAdmin && !(folder.permissions?.canDelete)) {
      this.toastService.showError('You do not have permission to delete this folder');
      return;
    }
    
    if (confirm(`Are you sure you want to delete the folder "${folder.name}"? All contents will be deleted.`)) {
      this.folderService.deleteFolder(folder.id || 0).subscribe({
        next: () => {
          console.log('Folder deleted successfully');
          
          // Remove from the appropriate list
          if (this.currentFolder === null) {
            // Remove from root folders
            this.rootFolders = this.rootFolders.filter(f => f.id !== folder.id);
          } else {
            // Remove from current folder contents
            this.currentFolderContents.folders = this.currentFolderContents.folders.filter(f => f.id !== folder.id);
          }
          
          this.closeMenus();
          this.toastService.showSuccess('Folder deleted successfully');
        },
        error: (error) => {
          console.error('Error deleting folder:', error);
          this.toastService.showError('Failed to delete folder');
        }
      });
    }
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
    if (!this.editingFile || (!this.isAdmin && !(this.editingFile.permissions?.canUpdate))) {
      this.toastService.showError('You do not have permission to update this file');
      this.showEditFileModal = false;
      return;
    }
    
    this.fileService.updateFile(this.editingFile.id || 0, this.editingFile.name).subscribe({
      next: (updatedFile) => {
        console.log('File updated:', updatedFile);
        this.showEditFileModal = false;
        
        // Update the file in the files list
        const index = this.currentFolderContents.files.findIndex(f => f.id === updatedFile.id);
        if (index !== -1) {
          this.currentFolderContents.files[index] = updatedFile;
        }
        
        this.toastService.showSuccess('File renamed successfully');
      },
      error: (error) => {
        console.error('Error updating file:', error);
        this.toastService.showError('Failed to rename file');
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

  // Get a specific permission for a user
  getUserPermission(userId: number, permission: 'canRead' | 'canUpdate' | 'canDelete' | 'canCreate'): boolean {
    const userPermission = this.selectedUsers.find(u => u.userId === userId);
    return userPermission ? userPermission[permission] : false;
  }

  // Get filtered users based on search text
  get filteredUsers() {
    return this.users
      .filter(user => !user.isAdmin && (this.userSearchText ? 
        user.username.toLowerCase().includes(this.userSearchText.toLowerCase()) : true
      ));
  }

  // Show the permissions management dialog
  showManagePermissionsDialog(folder: FolderDTO, event: Event): void {
    event.stopPropagation();
    this.permissionsFolder = folder;
    this.showManagePermissionsModal = true;
    this.selectedUsers = [];
    this.activePermTab = 'current';
    this.loadFolderPermissions(folder.id || 0);
    this.activeFolderMenu = null;
  }

  // Load the permissions for a folder
  loadFolderPermissions(folderId: number): void {
    this.folderService.getFolderPermissions(folderId).subscribe({
      next: (permissions: FolderPermissions) => {
        this.folderPermissions = permissions.userPermissions || [];
      },
      error: (error: any) => {
        console.error('Error loading folder permissions:', error);
        this.toastService.showError('Failed to load folder permissions');
      }
    });
  }

  // Edit a permission
  editPermission(permission: any): void {
    this.editingPermission = {...permission};
    this.showEditPermissionModal = true;
  }

  // Remove a permission
  removePermission(permission: {
    userId: number;
    username: string;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCreate: boolean;
  }): void {
    if (confirm(`Are you sure you want to remove permissions for ${permission.username}?`)) {
      this.folderService.removeUserPermission(this.permissionsFolder?.id || 0, permission.userId).subscribe({
        next: () => {
          this.toastService.showSuccess('Permission removed successfully');
          this.loadFolderPermissions(this.permissionsFolder?.id || 0);
        },
        error: (error: any) => {
          console.error('Error removing permission:', error);
          this.toastService.showError('Failed to remove permission');
        }
      });
    }
  }

  // Update a permission
  updatePermission(): void {
    if (!this.editingPermission || !this.permissionsFolder) {
      this.toastService.showError('Error updating permission');
      return;
    }
    
    // If read permission is removed, remove all other permissions too
    if (!this.editingPermission.canRead) {
      this.editingPermission.canCreate = false;
      this.editingPermission.canUpdate = false;
      this.editingPermission.canDelete = false;
    }
    
    this.folderService.setUserPermission(
      this.permissionsFolder.id || 0,
      this.editingPermission.userId,
      {
        canRead: this.editingPermission.canRead,
        canCreate: this.editingPermission.canCreate,
        canUpdate: this.editingPermission.canUpdate,
        canDelete: this.editingPermission.canDelete
      }
    ).subscribe({
      next: () => {
        this.toastService.showSuccess('Permission updated successfully');
        this.showEditPermissionModal = false;
        this.loadFolderPermissions(this.permissionsFolder?.id || 0);
      },
      error: (error) => {
        console.error('Error updating permission:', error);
        this.toastService.showError('Failed to update permission');
      }
    });
  }

  // Save permissions for selected users
  savePermissions(): void {
    if (!this.permissionsFolder || this.selectedUsers.length === 0) {
      this.showManagePermissionsModal = false;
      return;
    }

    // Process permissions one by one in sequence
    let savedCount = 0;
    const totalToSave = this.selectedUsers.length;
    
    // Process one permission at a time to avoid race conditions
    const processNextPermission = (index: number) => {
      if (index >= this.selectedUsers.length) {
        // All permissions processed
        this.toastService.showSuccess(`${savedCount} permissions saved successfully`);
        this.showManagePermissionsModal = false;
        this.selectedUsers = [];
        return;
      }
      
      const user = this.selectedUsers[index];
      const permissions: UserPermission = {
        canRead: user.canRead,
        canCreate: user.canCreate,
        canUpdate: user.canUpdate,
        canDelete: user.canDelete
      };
      
      this.folderService.setUserPermission(
        this.permissionsFolder?.id || 0,
        user.userId,
        permissions
      ).subscribe({
        next: () => {
          savedCount++;
          processNextPermission(index + 1);
        },
        error: (error: any) => {
          console.error(`Error saving permission for user ${user.userId}:`, error);
          // Continue processing the rest even if one fails
          processNextPermission(index + 1);
        }
      });
    };
    
    // Start processing permissions
    processNextPermission(0);
  }

  // Initialize folder positions based on current order
  initializeFolderPositions(): void {
    this.folderPositions.clear();
    
    // Set positions for root folders
    this.rootFolders.forEach((folder, index) => {
      if (folder.id) {
        this.folderPositions.set(folder.id, index);
      }
    });
    
    // Set positions for current folder contents
    this.currentFolderContents.folders.forEach((folder, index) => {
      if (folder.id) {
        this.folderPositions.set(folder.id, index);
      }
    });
  }

  // Update folder positions when folders are reordered
  updateFolderPositions(): void {
    // Sort folders based on positions
    this.rootFolders.sort((a, b) => {
      const posA = a.id ? this.folderPositions.get(a.id) || 0 : 0;
      const posB = b.id ? this.folderPositions.get(b.id) || 0 : 0;
      return posA - posB;
    });
    
    this.currentFolderContents.folders.sort((a, b) => {
      const posA = a.id ? this.folderPositions.get(a.id) || 0 : 0;
      const posB = b.id ? this.folderPositions.get(b.id) || 0 : 0;
      return posA - posB;
    });
    
    // Here you would also update the backend with the new order
    // This would require a new service method to save folder positions
  }

  // Folder drag and drop methods
  onFolderDragStart(folder: FolderDTO, event: DragEvent, source: 'sidebar' | 'content'): void {
    this.draggedFolder = folder;
    this.dragSource = source;
    
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', folder.id?.toString() || '');
    }
  }

  onFolderDragOver(folder: FolderDTO, event: DragEvent, target: 'sidebar' | 'content'): void {
    event.preventDefault();
    event.stopPropagation();
    
    if (this.draggedFolder && this.draggedFolder.id !== folder.id) {
      this.dragOverFolder = folder;
      this.dragTarget = target;
      
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  onFolderDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverFolder = null;
  }

  onFolderDrop(folder: FolderDTO, event: DragEvent, target: 'sidebar' | 'content'): void {
    event.preventDefault();
    event.stopPropagation();
    
    if (!this.draggedFolder || this.draggedFolder.id === folder.id) {
      return;
    }

    // Handle reordering within the same parent
    if (this.dragSource === target) {
      let folders = target === 'sidebar' ? this.rootFolders : this.currentFolderContents.folders;
      
      // Get indices
      const draggedIndex = folders.findIndex(f => f.id === this.draggedFolder?.id);
      const targetIndex = folders.findIndex(f => f.id === folder.id);
      
      if (draggedIndex !== -1 && targetIndex !== -1) {
        // Remove dragged folder from its current position
        const [draggedFolder] = folders.splice(draggedIndex, 1);
        
        // Insert it at the new position
        folders.splice(targetIndex, 0, draggedFolder);
        
        // Update UI - this would be replaced with a backend call in production
        if (target === 'sidebar') {
          this.rootFolders = [...folders];
        } else {
          this.currentFolderContents.folders = [...folders];
        }
        
        // In a real application, you would call a service method to update folder order
        // this.folderService.updateFolderOrder(folderId, newPosition);
      }
    }
    
    // Reset drag state
    this.draggedFolder = null;
    this.dragOverFolder = null;
    this.dragSource = null;
    this.dragTarget = null;
  }

  onContainerDragOver(event: DragEvent, target: 'sidebar' | 'content'): void {
    event.preventDefault();
    event.stopPropagation();
    
    if (this.draggedFolder) {
      this.dragTarget = target;
      
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  onContainerDrop(event: DragEvent, target: 'sidebar' | 'content'): void {
    event.preventDefault();
    event.stopPropagation();
    
    if (!this.draggedFolder) {
      return;
    }
    
    // Add the folder to the end of the target container
    if (this.dragSource !== target) {
      let sourceContainer = this.dragSource === 'sidebar' ? this.rootFolders : this.currentFolderContents.folders;
      let targetContainer = target === 'sidebar' ? this.rootFolders : this.currentFolderContents.folders;
      
      // Remove from source container
      const draggedIndex = sourceContainer.findIndex(f => f.id === this.draggedFolder?.id);
      if (draggedIndex !== -1) {
        const [draggedFolder] = sourceContainer.splice(draggedIndex, 1);
        
        // Add to target container
        targetContainer.push(draggedFolder);
        
        // Update UI
        if (this.dragSource === 'sidebar') {
          this.rootFolders = [...sourceContainer];
        } else {
          this.currentFolderContents.folders = [...sourceContainer];
        }
        
        if (target === 'sidebar') {
          this.rootFolders = [...targetContainer];
        } else {
          this.currentFolderContents.folders = [...targetContainer];
        }
        
        // In a real application, you would update the folder's parent
        // this.folderService.moveFolder(draggedFolder.id, newParentId);
      }
    }
    
    // Reset drag state
    this.draggedFolder = null;
    this.dragSource = null;
    this.dragTarget = null;
  }
}

