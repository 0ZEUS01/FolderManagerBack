import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from '../models/file.dto';
import { FolderDTO } from '../models/folder.dto';
import { RecentAccessDTO } from '../models/recent-access.dto';

export interface FolderContents {
  folders: FolderDTO[];
  files: FileDTO[];
  currentFolder: FolderDTO;
}

export interface UserPermission {
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface FolderPermissions {
  userPermissions: Array<{
    userId: number;
    username: string;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCreate: boolean;
  }>;
  entityPermissions: Array<any>;
}

@Injectable({
  providedIn: 'root'
})
export class FolderService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  getRootFolders(): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/api/folders/root`);
  }

  createFolder(name: string, parentId: number | null = null): Observable<FolderDTO> {
    return this.http.post<FolderDTO>(`${this.apiUrl}/api/folders`, { name, parentFolderId: parentId });
  }

  getFolder(id: number): Observable<FolderDTO> {
    return this.http.get<FolderDTO>(`${this.apiUrl}/api/folders/${id}`);
  }

  getAllFolders(): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/api/folders`);
  }

  getFoldersByParent(parentId: number | null): Observable<FolderDTO[]> {
    const url = parentId === null ? `${this.apiUrl}/api/folders/root` : `${this.apiUrl}/api/folders/${parentId}/children`;
    return this.http.get<FolderDTO[]>(url);
  }

  updateFolder(folderId: number, name: string): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/api/folders/${folderId}`, { name });
  }

  toggleFolderPin(folderId: number, isPinned: boolean): Observable<FolderDTO> {
    return this.http.post<FolderDTO>(`${this.apiUrl}/api/folders/${folderId}/pin`, { pinned: isPinned });
  }

  deleteFolder(folderId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/folders/${folderId}`);
  }

  getFolderContents(folderId: number): Observable<FolderContents> {
    return forkJoin({
      contents: this.http.get<{ folders: FolderDTO[], files: FileDTO[] }>(`${this.apiUrl}/api/folders/${folderId}/contents`),
      folder: this.getFolder(folderId)
    }).pipe(
      map(result => {
        // Group shapefile components to show only the main .shp file
        const files = this.filterShapefileComponents(result.contents.files);
        
        return {
          folders: result.contents.folders,
          files: files,
          currentFolder: result.folder
        };
      })
    );
  }

  /**
   * Groups shapefile components and filters out accessory files (.shx, .dbf, .prj, .cpg, .qix, .qmd), 
   * keeping only the main .shp file in the result list.
   * 
   * @param files List of files
   * @returns Filtered list with only the main component of each shapefile
   */
  private filterShapefileComponents(files: FileDTO[]): FileDTO[] {
    if (!files || files.length === 0) {
      return [];
    }
    
    const result: FileDTO[] = [];
    const shapefileGroups = new Map<string, FileDTO[]>();
    
    // First pass: identify shapefile components and group them by base name
    for (const file of files) {
      if (this.isShapefileComponent(file.name)) {
        const baseName = this.getShapefileBaseName(file.name);
        if (!shapefileGroups.has(baseName)) {
          shapefileGroups.set(baseName, []);
        }
        shapefileGroups.get(baseName)?.push(file);
      } else {
        // Non-shapefile files are added directly to the result
        result.push(file);
      }
    }
    
    // Second pass: for each shapefile group, select a representative file (prioritize .shp)
    for (const [_, components] of shapefileGroups.entries()) {
      if (components.length === 0) continue;
      
      // Try to find the .shp file first, as it's the main file
      const shpFile = components.find(f => f.name.toLowerCase().endsWith('.shp'));
      
      if (shpFile) {
        result.push(shpFile);
      } else {
        // If no .shp file, use the first component
        result.push(components[0]);
      }
    }
    
    return result;
  }

  /**
   * Check if a file is a shapefile component
   */
  private isShapefileComponent(fileName: string): boolean {
    if (!fileName) return false;
    
    const extension = this.getFileExtension(fileName).toLowerCase();
    return ['shp', 'shx', 'dbf', 'prj', 'cpg', 'qix', 'qmd'].includes(extension);
  }

  /**
   * Get file extension
   */
  private getFileExtension(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return fileName.substring(lastDotIndex + 1);
  }

  /**
   * Get file base name (without extension)
   */
  private getShapefileBaseName(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
  }

  moveFolder(folderId: number, newParentId: number | null): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/api/folders/${folderId}/move`, { parentId: newParentId });
  }

  getFolderPath(folderId: number): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/api/folders/${folderId}/path`);
  }

  getRecentFolders(): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/folders/recent`);
  }

  setUserPermission(folderId: number, userId: number, permissions: UserPermission): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/permissions/folder/${folderId}/user/${userId}`, permissions);
  }

  getFolderPermissions(folderId: number): Observable<FolderPermissions> {
    return this.http.get<FolderPermissions>(`${this.apiUrl}/api/permissions/folder/${folderId}`);
  }

  removeUserPermission(folderId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/permissions/user?folderId=${folderId}&userId=${userId}`);
  }

  // Save folder positions
  saveFolderPosition(folderId: number, position: number, parentId: number | null): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/positions`, {
      folderId: folderId,
      position: position,
      parentId: parentId
    });
  }

  // Get folder positions for a parent folder
  getFolderPositions(parentId: number | null): Observable<any> {
    const endpoint = parentId ? `${this.apiUrl}/api/positions/${parentId}` : `${this.apiUrl}/api/positions/root`;
    return this.http.get<any>(endpoint);
  }

  // Get root files
  getRootFiles(): Observable<FileDTO[]> {
    return this.http.get<FileDTO[]>(`${this.apiUrl}/api/files/root`).pipe(
      map(files => this.filterShapefileComponents(files))
    );
  }

  // Get folder by ID
  getFolderById(id: number): Observable<FolderDTO> {
    return this.http.get<FolderDTO>(`${this.apiUrl}/api/folders/${id}`);
  }
}