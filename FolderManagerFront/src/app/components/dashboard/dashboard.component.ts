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
import { TranslateModule } from '@ngx-translate/core';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { FilePreviewComponent } from '../file-preview/file-preview.component';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ClickOutsideDirective,
    TranslateModule,
    LanguageSelectorComponent,
    FilePreviewComponent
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
  
  // Properties for long press detection
  private longPressTimer: any = null;
  private readonly LONG_PRESS_DURATION = 500; // 500ms for long press
  private isLongPress = false;
  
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
  
  // Properties for confirmation modal
  showConfirmModal = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmAction: () => void = () => {}; // Function to call when user confirms

  // Navigation history
  private navigationHistory: (FolderDTO | null)[] = [null]; // Start with home
  private navigationIndex: number = 0;

  // Add these properties for file preview
  selectedFile: FileDTO | null = null;
  isPreviewOpen: boolean = false;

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
    
    // Check if there's a saved folder ID and restore it
    const savedFolderId = localStorage.getItem('currentFolderId');
    if (savedFolderId) {
      // Convert to number and fetch the folder
      const folderId = parseInt(savedFolderId, 10);
      if (!isNaN(folderId)) {
        this.restoreFolderNavigation(folderId);
      }
    }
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
    return new Promise((resolve, reject) => {
      this.folderService.getRootFolders().subscribe({
        next: (folders) => {
          this.rootFolders = folders;
          
          // Load folder positions for root folders
          this.folderService.getFolderPositions(null).subscribe({
            next: (positions) => {
              // Apply positions from server
              this.applyFolderPositions(positions, 'sidebar');
              // Sort folders with pinned ones at the top
              this.sortFolders();
              resolve();
            },
            error: (error) => {
              console.error('Error loading folder positions:', error);
              // Initialize positions anyway
              this.initializeFolderPositions();
              // Sort folders with pinned ones at the top
              this.sortFolders();
              resolve();
            }
          });
        },
        error: (error) => {
          console.error('Error loading root folders:', error);
          reject(error);
        }
      });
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

  loadFolderContents(folder: FolderDTO | null, isHomeClick: boolean = false): void {
    this.loading = true;

    // Handle navigation history
    if (isHomeClick) {
        // For home clicks, clear history and start fresh
        this.navigationHistory = [null];
        this.navigationIndex = 0;
    } else {
        // Only modify history if we're not navigating through it
        const isNavigatingThroughHistory = this.navigationHistory[this.navigationIndex] === folder ||
            (this.navigationHistory[this.navigationIndex] === null && folder === null);

        if (!isNavigatingThroughHistory) {
            // Remove any forward history if we're not at the end
            this.navigationHistory = this.navigationHistory.slice(0, this.navigationIndex + 1);
            // Add the new folder to history
            this.navigationHistory.push(folder);
            this.navigationIndex = this.navigationHistory.length - 1;
        }
    }

    this.selectedFolderId = folder?.id || null;
    this.currentFolder = folder;
    
    if (folder === null) {
        // If at root level, show folders and files
        this.currentFolderContents = { folders: [], files: [] };
        this.breadcrumb = [];
        
        // Load recent items
        this.loadRecentAccess().then(() => {
            this.loading = false;
        });
    } else {
        // Load specific folder contents
        this.folderService.getFolderById(folder.id).subscribe({
            next: (folder) => {
                this.currentFolder = folder;
                
                this.folderService.getFolderContents(folder.id).subscribe({
                    next: (contents) => {
                        this.currentFolderContents = contents;
                        this.loading = false;
                        
                        // Load folder positions for this folder
                        this.folderService.getFolderPositions(folder.id).subscribe({
                            next: (positions) => {
                                this.applyFolderPositions(positions, 'content');
                                this.sortFolders();
                            },
                            error: (error) => {
                                console.error('Error loading folder positions:', error);
                                this.initializeFolderPositions();
                                this.sortFolders();
                            }
                        });
                        
                        // Load breadcrumb
                        this.loadBreadcrumb(folder.id);
                    },
                    error: (error) => {
                        console.error('Error loading folder contents:', error);
                        this.loading = false;
                    }
                });
            },
            error: (error) => {
                console.error('Error loading folder:', error);
                this.loading = false;
            }
        });
    }

    if (folder) {
        localStorage.setItem('currentFolderId', folder.id?.toString() || '');
    } else if (isHomeClick) {
        localStorage.removeItem('currentFolderId');
    }
  }

  goBack(): void {
    if (this.canGoBack()) {
        this.navigationIndex--;
        const previousFolder = this.navigationHistory[this.navigationIndex];
        this.loadFolderContents(previousFolder);
    }
  }

  canGoBack(): boolean {
    return this.navigationIndex > 0;
  }

  canGoForward(): boolean {
    return this.navigationIndex < this.navigationHistory.length - 1;
  }

  goForward(): void {
    if (this.canGoForward()) {
        this.navigationIndex++;
        const nextFolder = this.navigationHistory[this.navigationIndex];
        this.loadFolderContents(nextFolder);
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

  downloadFile(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    if (!this.isAdmin && !(file.permissions?.canRead)) {
      this.toastService.show('You do not have permission to download this file', 'error');
      return;
    }
    
    this.fileService.downloadFile(file.id || 0).subscribe({
      next: (response) => {
        // Get the blob from the response
        const blob = response.data;
        
        // Get the file name from Content-Disposition header if available
        let fileName = file.name;
        
        // If the response has a filename, use it (this will handle shapefile zips correctly)
        if (response.filename) {
          fileName = response.filename;
          console.log('Using filename from response:', fileName);
        } else if (this.isShapefileComponent(file.name)) {
          // Fallback: If it's a shapefile, use the base name for the zip file
          const baseName = this.getFileBaseName(file.name);
          fileName = `${baseName}.zip`;
          console.log('Using shapefile base name for zip:', fileName);
        }
        
        // Create a URL for the blob
        const url = window.URL.createObjectURL(blob);
        
        // Create an anchor element and set its href to the blob URL
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName; // Set the file name
        
        // Append the anchor to the body, click it, and then remove it
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.closeMenus();
        this.toastService.show('File downloaded successfully', 'success');
      },
      error: (error) => {
        console.error('Error downloading file:', error);
        if (error.status === 404) {
          this.toastService.show('File is no longer available on the server', 'error');
        } else {
          this.toastService.show('Error downloading file. Please try again', 'error');
        }
      }
    });
  }

  // Helper method to check if a file is a shapefile component
  private isShapefileComponent(fileName: string): boolean {
    if (!fileName) return false;
    
    const extension = this.getFileExtension(fileName).toLowerCase();
    return ['shp', 'shx', 'dbf', 'prj', 'cpg'].includes(extension);
  }
  
  // Get file extension - making this public as it's used in templates
  public getFileExtension(fileName: string): string {
    const parts = fileName.split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }
  
  // Get file base name (without extension)
  private getFileBaseName(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
  }

  deleteFile(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    if (!this.isAdmin && !(file.permissions?.canDelete)) {
      this.toastService.show('You do not have permission to delete this file', 'error');
      return;
    }
    
    this.confirmTitle = 'Delete File';
    this.confirmMessage = `Are you sure you want to delete the file "${file.name}"?`;
    
    this.confirmAction = () => {
      this.fileService.deleteFile(file.id || 0).subscribe({
        next: () => {
          console.log('File deleted successfully');
          
          // Remove from current folder contents
          this.currentFolderContents.files = this.currentFolderContents.files.filter(f => f.id !== file.id);
          
          this.closeMenus();
          this.toastService.show('File deleted successfully', 'success');
          this.showConfirmModal = false;
        },
        error: (error) => {
          console.error('Error deleting file:', error);
          this.toastService.show('Failed to delete file', 'error');
          this.showConfirmModal = false;
        }
      });
    };
    
    this.showConfirmModal = true;
  }

  onFileUploaded(): void {
    if (this.selectedFolderId !== null) {
      this.loadFolderContentsById(this.selectedFolderId);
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
    this.loadFolderContents(folder);
    // Save the current folder ID to localStorage
    localStorage.setItem('currentFolderId', folder.id?.toString() || '');
  }

  onFileDeleted(): void {
    if (this.selectedFolderId !== null) {
      this.loadFolderContentsById(this.selectedFolderId);
    } else {
      this.loadInitialContents();
    }
  }

  onRecentItemClick(item: RecentAccessDTO): void {
    if (item.type === 'FOLDER') {
      this.accessHistoryService.recordFolderAccess(item.itemId).subscribe({
        next: () => {
          this.loadFolderContentsById(item.itemId, true);
          this.loadRecentAccess(); // Refresh recent items
        },
        error: (error) => {
          console.error('Error recording folder access:', error);
          this.loadFolderContentsById(item.itemId, true); // Still load contents even if recording fails
        }
      });
    } else {
      this.accessHistoryService.recordFileAccess(item.itemId, 'FILE_OPEN').subscribe({
        next: () => {
          // Create a temporary FileDTO to pass to previewFile
          const tempFile: FileDTO = {
            id: item.itemId,
            name: item.name,
            size: 0,
            mimeType: '',
            createdAt: new Date(),
            updatedAt: new Date(),
            permissions: {
              canRead: true,
              canUpdate: true,
              canDelete: true,
              canCreate: true
            }
          };
          
          // Preview file directly
          this.previewFile(tempFile);
          this.loadRecentAccess(); // Refresh recent items
        },
        error: (error) => {
          console.error('Error recording file access:', error);
        }
      });
    }
  }

  showCreateFolderDialog(): void {
    this.showCreateFolderModal = true;
    this.newFolderName = '';
    this.selectedUsers = [];
    this.userSearchText = ''; // Clear any search filters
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
          // Use the loadFolderContentsById helper method
          this.loadFolderContentsById(parentId);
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
    if (!files || files.length === 0) {
      return;
    }
    
    const folderId = this.currentFolder ? this.currentFolder.id : null;
    const formData = new FormData();
    
    // Add all files to the form data
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    
    // Add the folder ID if it exists
    if (folderId !== null) {
      formData.append('folderId', folderId.toString());
    }
    
    // Upload all files at once
    const uploadPromises: Promise<any>[] = [];
    
    files.forEach((file) => {
      const uploadPromise = this.fileService.uploadFile(file, folderId).toPromise();
      uploadPromises.push(uploadPromise);
    });

    Promise.all(uploadPromises)
      .then(() => {
        this.showFileUploadModal = false; // Close modal after successful upload
        // Refresh both root folders and current folder contents
        if (this.currentFolder) {
          this.loadFolderContents(this.currentFolder);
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
        canCreate: true
      };
    }
    
    this.activeFileMenu = file.id !== undefined ? (this.activeFileMenu === file.id ? null : file.id) : null;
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
    if (!this.editingFolder) {
      return;
    }
    
    this.folderService.updateFolder(this.editingFolder.id || 0, this.editingFolderName).subscribe({
      next: (folder) => {
        this.toastService.show(`Folder "${folder.name}" updated successfully`, 'success');
        
        // Update the folder in the list
        if (this.currentFolder && this.currentFolder.id === folder.id) {
          this.currentFolder = folder;
        }
        
        // Reload the current content to reflect changes
        if (this.currentFolder) {
          this.loadFolderContents(this.currentFolder);
        } else {
          this.loadRootFolders().then(() => {
            this.currentFolderContents = { folders: [...this.rootFolders], files: [] };
          });
        }
        
        this.showEditFolderModal = false;
        this.editingFolder = null;
      },
      error: (error) => {
        console.error('Error updating folder:', error);
        this.toastService.show('Failed to update folder', 'error');
      }
    });
  }

  deleteFolder(folder: FolderDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    this.confirmTitle = 'Delete Folder';
    this.confirmMessage = `Are you sure you want to delete "${folder.name}"? This will also delete all subfolders and files.`;
    
    this.confirmAction = () => {
      this.folderService.deleteFolder(folder.id || 0).subscribe({
        next: () => {
          this.toastService.show(`Folder "${folder.name}" deleted successfully`, 'success');
          
          // Refresh the folder list
          if (this.currentFolder) {
            // If we're in a folder that's not being deleted, reload its contents
            if (this.currentFolder.id !== folder.id) {
              this.loadFolderContents(this.currentFolder);
            } else {
              // If we're deleting the current folder, go to parent or home
              if (this.currentFolder.parentFolder) {
                this.loadFolderContentsById(this.currentFolder.parentFolder.id);
              } else {
                this.loadFolderContents(null, true);
              }
            }
          } else {
            // If we're at root level, reload root folders
            this.loadRootFolders().then(() => {
              this.currentFolderContents = { folders: [...this.rootFolders], files: [] };
            });
          }
          
          this.activeFolderMenu = null;
          this.showConfirmModal = false;
        },
        error: (error) => {
          console.error('Error deleting folder:', error);
          this.toastService.show('Failed to delete folder', 'error');
          this.showConfirmModal = false;
        }
      });
    };
    
    this.showConfirmModal = true;
  }

  openFolder(item: FolderDTO | RecentAccessDTO): void {
    if ('folderId' in item) {
      // Handle RecentAccessDTO by using loadFolderContentsById
      this.loadFolderContentsById(item.folderId as number);
    } else {
      // For FolderDTO, we can use a type assertion to make TypeScript happy
      this.loadFolderContents(item as FolderDTO);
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
      this.toastService.show('You do not have permission to update this file', 'error');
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
        
        this.toastService.show('File renamed successfully', 'success');
      },
      error: (error) => {
        console.error('Error updating file:', error);
        this.toastService.show('Failed to rename file', 'error');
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
      this.loadFolderContentsById(this.currentFolder.parentFolder.id);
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
    let filteredList = this.users.filter(user => 
      // Always exclude admin users from the list
      !user.isAdmin && 
      // Apply search filter if there's search text
      (this.userSearchText ? 
        user.username.toLowerCase().includes(this.userSearchText.toLowerCase()) 
        : true
      )
    );

    // If we're in the Add Permissions tab, exclude users who already have permissions
    if (this.activePermTab === 'add') {
      const existingUserIds = new Set(this.folderPermissions.map(p => p.userId));
      filteredList = filteredList.filter(user => !existingUserIds.has(user.id || 0));
    }

    return filteredList;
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
      next: (permissions) => {
        // Assuming permissions has a userPermissions property based on the FolderPermissions interface
        if (permissions.userPermissions) {
          this.folderPermissions = permissions.userPermissions.map(p => ({
            userId: p.userId,
            username: p.username,
            canRead: p.canRead,
            canCreate: p.canCreate,
            canUpdate: p.canUpdate,
            canDelete: p.canDelete
          }));
        } else {
          // Handle the case where userPermissions is not available
          this.folderPermissions = [];
        }
        
        this.showManagePermissionsModal = true;
      },
      error: (err) => {
        console.error('Error loading folder permissions:', err);
        this.toastService.show('Could not load permissions', 'error');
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
    this.confirmTitle = 'Remove Permissions';
    this.confirmMessage = `Are you sure you want to remove permissions for ${permission.username}?`;
    
    this.confirmAction = () => {
      this.folderService.removeUserPermission(this.permissionsFolder?.id || 0, permission.userId).subscribe({
        next: () => {
          this.toastService.show('Permission removed successfully', 'success');
          this.loadFolderPermissions(this.permissionsFolder?.id || 0);
          this.showConfirmModal = false;
        },
        error: (error: any) => {
          console.error('Error removing permission:', error);
          this.toastService.show('Failed to remove permission', 'error');
          this.showConfirmModal = false;
        }
      });
    };
    
    this.showConfirmModal = true;
  }

  // Update a permission
  updatePermission(): void {
    if (!this.editingPermission || !this.permissionsFolder) {
      this.toastService.show('Error updating permission', 'error');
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
        this.toastService.show('Permission updated successfully', 'success');
        this.showEditPermissionModal = false;
        this.loadFolderPermissions(this.permissionsFolder?.id || 0);
      },
      error: (error) => {
        console.error('Error updating permission:', error);
        this.toastService.show('Failed to update permission', 'error');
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
        this.toastService.show(`${savedCount} permissions saved successfully`, 'success');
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
    // Clear current positions
    this.folderPositions.clear();
    
    // Set new positions for root folders
    this.rootFolders.forEach((folder, index) => {
      if (folder.id) {
        this.folderPositions.set(folder.id, index);
      }
    });
    
    // Set new positions for current folder contents
    this.currentFolderContents.folders.forEach((folder, index) => {
      if (folder.id) {
        this.folderPositions.set(folder.id, index);
      }
    });
    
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
    
    if (!this.draggedFolder) return;
    
    // Reset UI states
    this.dragOverFolder = null;
    
    // Don't do anything if dropping on itself
    if (this.draggedFolder.id === folder.id) {
      this.draggedFolder = null;
      this.dragSource = null;
      this.dragTarget = null;
      return;
    }
    
    // If moving between different areas, handle differently
    if (this.dragSource !== target) {
      // Handle moving from sidebar to content or vice versa
      const parentId = target === 'content' ? this.currentFolder?.id || null : null;
      
      // Move the folder to a new parent
      this.folderService.moveFolder(this.draggedFolder.id, parentId).subscribe({
        next: () => {
          // Update UI
          if (this.dragSource === 'sidebar') {
            // Remove from root folders
            this.rootFolders = this.rootFolders.filter(f => f.id !== this.draggedFolder?.id);
            // Add to current folder contents if visible
            if (target === 'content') {
              this.currentFolderContents.folders.push(this.draggedFolder!);
            }
          } else {
            // Remove from current folder
            this.currentFolderContents.folders = this.currentFolderContents.folders.filter(
              f => f.id !== this.draggedFolder?.id
            );
            // Add to root folders if moved to sidebar
            if (target === 'sidebar') {
              this.rootFolders.push(this.draggedFolder!);
            }
          }
          
          // Update positions in the target container
          this.updateFolderPositions();
          this.saveFolderPositionsToServer(target === 'content' ? this.currentFolder?.id || null : null);
          
          this.toastService.show('Folder moved successfully', 'success');
        },
        error: (error) => {
          console.error('Error moving folder:', error);
          this.toastService.show('Failed to move folder', 'error');
        },
        complete: () => {
          this.draggedFolder = null;
          this.dragSource = null;
          this.dragTarget = null;
        }
      });
      
      return;
    }
    
    // Get the current container folders
    const folders = target === 'sidebar' ? this.rootFolders : this.currentFolderContents.folders;
    
    // Get the positions
    const fromIndex = folders.findIndex(f => f.id === this.draggedFolder?.id);
    const toIndex = folders.findIndex(f => f.id === folder.id);
    
    if (fromIndex !== -1 && toIndex !== -1) {
      // Reorder the array
      const [removed] = folders.splice(fromIndex, 1);
      folders.splice(toIndex, 0, removed);
      
      // Update positions
      this.updateFolderPositions();
      
      // Save positions to server
      const parentId = target === 'content' ? this.currentFolder?.id || null : null;
      this.saveFolderPositionsToServer(parentId);
    }
    
    // Reset drag state
    this.draggedFolder = null;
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
    
    if (!this.draggedFolder) return;
    
    // Reset UI states
    this.dragOverFolder = null;
    
    // If moving between different areas, handle differently
    if (this.dragSource !== target) {
      // Handle moving from sidebar to content or vice versa
      const parentId = target === 'content' ? this.currentFolder?.id || null : null;
      
      // Move the folder to a new parent
      this.folderService.moveFolder(this.draggedFolder.id, parentId).subscribe({
        next: () => {
          // Update UI
          if (this.dragSource === 'sidebar') {
            // Remove from root folders
            this.rootFolders = this.rootFolders.filter(f => f.id !== this.draggedFolder?.id);
            // Add to current folder contents if visible
            if (target === 'content') {
              this.currentFolderContents.folders.push(this.draggedFolder!);
            }
          } else {
            // Remove from current folder
            this.currentFolderContents.folders = this.currentFolderContents.folders.filter(
              f => f.id !== this.draggedFolder?.id
            );
            // Add to root folders if moved to sidebar
            if (target === 'sidebar') {
              this.rootFolders.push(this.draggedFolder!);
            }
          }
          
          // Update positions in the target container
          this.updateFolderPositions();
          this.saveFolderPositionsToServer(target === 'content' ? this.currentFolder?.id || null : null);
          
          this.toastService.show('Folder moved successfully', 'success');
        },
        error: (error) => {
          console.error('Error moving folder:', error);
          this.toastService.show('Failed to move folder', 'error');
        },
        complete: () => {
          this.draggedFolder = null;
          this.dragSource = null;
          this.dragTarget = null;
        }
      });
      
      return;
    }
    
    // When dropping on the container, just add to the end
    // No need to reorder as the item is already in the array
    
    // Update positions
    this.updateFolderPositions();
    
    // Save positions to server
    const parentId = target === 'content' ? this.currentFolder?.id || null : null;
    this.saveFolderPositionsToServer(parentId);
    
    // Reset drag state
    this.draggedFolder = null;
    this.dragSource = null;
    this.dragTarget = null;
  }

  // Save folder positions to the server
  saveFolderPositionsToServer(parentId: number | null): void {
    // Create an array of positions to save
    const positions = Array.from(this.folderPositions.entries()).map(([folderId, position]) => {
      return {
        folderId: folderId,
        position: position,
        parentId: parentId
      };
    });
    
    // Save each position to the server
    positions.forEach(pos => {
      this.folderService.saveFolderPosition(pos.folderId, pos.position, pos.parentId).subscribe({
        next: () => {
          // Position saved successfully
        },
        error: (error) => {
          // Skip 403 errors (permission denied) silently
          if (error.status !== 403) {
            console.error('Error saving folder position:', error);
            this.toastService.show('Error saving folder position. Changes may not persist.', 'error');
          }
        }
      });
    });
  }

  // Apply folder positions from server data
  applyFolderPositions(positions: Array<{folderId: number, position: number}>, target: 'sidebar' | 'content'): void {
    if (!positions || positions.length === 0) {
      this.initializeFolderPositions();
      this.sortFolders();
      return;
    }
    
    // Clear current positions
    this.folderPositions.clear();
    
    // Add positions from server
    positions.forEach(pos => {
      this.folderPositions.set(pos.folderId, pos.position);
    });
    
    // Sort folders with pinned status taking precedence over position
    this.sortFolders();
  }

  onFolderMouseDown(folder: FolderDTO, event: MouseEvent): void {
    this.isLongPress = false;
    this.longPressTimer = setTimeout(() => {
      this.isLongPress = true;
      // Start dragging
      this.onFolderDragStart(folder, event as any, 'content');
    }, this.LONG_PRESS_DURATION);
  }

  onFolderMouseUp(folder: FolderDTO, event: MouseEvent): void {
    clearTimeout(this.longPressTimer);
    if (!this.isLongPress) {
      // If it wasn't a long press, handle as a click
      this.openFolder(folder);
    }
    this.isLongPress = false;
  }

  onFolderMouseMove(event: MouseEvent): void {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.isLongPress = false;
    }
  }

  goHome(): void {
    // Clear current folder selection
    this.currentFolder = null;
    // Load initial contents to show recent folders and files
    this.loadInitialContents();
    // Reset navigation history but in a way that doesn't break forward/back navigation
    this.folderHistory = [0]; // Use 0 to represent home
    this.currentHistoryIndex = 0;
    // Clear the saved folder ID
    localStorage.removeItem('currentFolderId');
  }

  resetNavigation(): void {
    // Reset your navigation history
    this.folderHistory = [0]; // Use 0 to represent home
    this.currentHistoryIndex = 0;
  }

  // Add this new method to restore folder navigation
  private restoreFolderNavigation(folderId: number): void {
    this.loading = true;
    this.folderService.getFolderById(folderId).subscribe({
      next: (folder) => {
        if (folder) {
          // Restore the folder
          this.loadFolderContents(folder);
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error restoring folder navigation:', error);
        this.loading = false;
        // Clear the saved folder ID if we couldn't restore it
        localStorage.removeItem('currentFolderId');
      }
    });
  }

  // Add this helper method to fetch a folder by ID and then load its contents
  private loadFolderContentsById(folderId: number | null, isHomeClick: boolean = false): void {
    if (folderId === null) {
      // If null, load the home page with recent items
      this.loadFolderContents(null, isHomeClick);
      return;
    }
    
    this.loading = true;
    this.folderService.getFolderById(folderId).subscribe({
      next: (folder) => {
        if (folder) {
          // Don't pass isHomeClick here to preserve navigation history
          this.loadFolderContents(folder, false);
        } else {
          // If folder not found, go to home
          this.loadFolderContents(null, true);
          console.error(`Folder with ID ${folderId} not found`);
          localStorage.removeItem('currentFolderId');
        }
      },
      error: (error) => {
        console.error('Error loading folder:', error);
        // If error, go to home
        this.loadFolderContents(null, true);
        localStorage.removeItem('currentFolderId');
      }
    });
  }

  // Method to cancel confirmation
  cancelConfirmation(): void {
    this.showConfirmModal = false;
    this.confirmAction = () => {};
  }

  // Formats the file size into a human-readable format
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Add the toggleFolderPin method
  toggleFolderPin(folder: FolderDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    // Toggle the pinned status
    const newPinnedStatus = !folder.pinned;
    
    this.folderService.toggleFolderPin(folder.id, newPinnedStatus).subscribe({
      next: (updatedFolder) => {
        // Update the folder in the lists
        if (this.currentFolderContents && this.currentFolderContents.folders) {
          const index = this.currentFolderContents.folders.findIndex(f => f.id === folder.id);
          if (index !== -1) {
            this.currentFolderContents.folders[index] = updatedFolder;
          }
        }
        
        if (this.rootFolders) {
          const index = this.rootFolders.findIndex(f => f.id === folder.id);
          if (index !== -1) {
            this.rootFolders[index] = updatedFolder;
          }
        }
        
        // Sort folders to show pinned ones at the top
        this.sortFolders();
        
        // Close any open menu
        this.activeFolderMenu = null;
        
        // Show confirmation toast
        const message = newPinnedStatus ? 
          `Folder "${folder.name}" pinned to top` : 
          `Folder "${folder.name}" unpinned`;
        this.toastService.show(message, 'success');
      },
      error: (error) => {
        console.error('Error toggling pin status:', error);
        this.toastService.show('Failed to update folder pin status', 'error');
      }
    });
  }
  
  // Add a method to sort folders with pinned ones at the top
  sortFolders(): void {
    // Sort root folders - pinned folders first, then by name
    if (this.rootFolders) {
      this.rootFolders.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        
        // If both have the same pinned status, sort by folder positions
        const posA = a.id ? this.folderPositions.get(a.id) || 0 : 0;
        const posB = b.id ? this.folderPositions.get(b.id) || 0 : 0;
        return posA - posB;
      });
    }
    
    // Sort current folder contents - pinned folders first, then by name
    if (this.currentFolderContents && this.currentFolderContents.folders) {
      this.currentFolderContents.folders.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        
        // If both have the same pinned status, sort by folder positions
        const posA = a.id ? this.folderPositions.get(a.id) || 0 : 0;
        const posB = b.id ? this.folderPositions.get(b.id) || 0 : 0;
        return posA - posB;
      });
    }
  }

  // Add this method to handle file click for preview
  onFileClick(file: FileDTO): void {
    // Record this access in history
    if (file.id) {
      this.accessHistoryService.recordFileAccess(file.id, 'FILE_OPEN').subscribe();
    }
    
    // Preview file directly instead of showing menu
    this.previewFile(file);
  }
  
  // Add this method to close the preview
  closePreview(): void {
    this.isPreviewOpen = false;
    this.selectedFile = null;
  }

  // Add this method to get the preview type from a file
  getPreviewType(mimeType: string, fileName: string): string {
    return this.fileService.getPreviewType(mimeType, fileName);
  }

  showFolderPermissions(folder: FolderDTO, event: Event): void {
    event.stopPropagation();
    this.permissionsFolder = folder;
    
    // Get current permissions
    this.folderService.getFolderPermissions(folder.id).subscribe({
      next: (permissions) => {
        this.folderPermissions = permissions.userPermissions.map((p: {
          userId: number;
          username: string;
          canRead: boolean;
          canCreate: boolean;
          canUpdate: boolean;
          canDelete: boolean;
        }) => ({
          userId: p.userId,
          username: p.username,
          canRead: p.canRead,
          canCreate: p.canCreate,
          canUpdate: p.canUpdate,
          canDelete: p.canDelete
        }));
        
        this.showManagePermissionsModal = true;
      },
      error: (err) => {
        console.error('Error loading folder permissions:', err);
        this.toastService.show('Could not load permissions', 'error');
      }
    });
  }

  // Add this method to preview files
  previewFile(file: FileDTO, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    
    // Record this access in history if it has an ID
    if (file.id) {
      this.accessHistoryService.recordFileAccess(file.id, 'FILE_OPEN').subscribe();
    }
    
    // Set current file for preview
    this.selectedFile = file;
    
    // Always try to get extension for better detection
    const extension = this.getFileExtension(file.name).toLowerCase();
    console.log('Detected extension:', extension);
    
    // Force MIME type based on extension regardless of original mime type
    let mimeType = file.mimeType || '';
    
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) {
      mimeType = `image/${extension}`;
    } else if (extension === 'pdf') {
      mimeType = 'application/pdf';
    } else if (['shp', 'shx', 'dbf', 'prj', 'cpg'].includes(extension)) {
      // For any shapefile component, use shapefile mime type
      mimeType = 'application/x-esri-shape';
    } else if (extension === 'txt') {
      mimeType = 'text/plain';
    } else if (['html', 'htm'].includes(extension)) {
      mimeType = 'text/html';
    } else if (extension === 'json') {
      mimeType = 'application/json';
    } else if (extension === 'xml') {
      mimeType = 'application/xml';
    } else if (extension === 'csv') {
      mimeType = 'text/csv';
    }
    
    console.log('Final MIME type for preview check:', mimeType);
    console.log('Can preview?', this.fileService.canPreview(mimeType));
    
    // Check if file can be previewed
    if (this.fileService.canPreview(mimeType)) {
      // Force the correct mime type on the file for use in the preview component
      this.selectedFile.mimeType = mimeType;
      this.isPreviewOpen = true;
    } else {
      // If not previewable, download the file instead
      this.downloadFile(file);
    }
    
    this.closeMenus();
  }

  // Handle fullscreen changes from the preview component
  onPreviewFullscreenChange(isFullscreen: boolean): void {
    console.log('Preview fullscreen changed:', isFullscreen);
    // You can add additional actions here if needed when fullscreen changes
  }
}

