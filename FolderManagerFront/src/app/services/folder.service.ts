import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from './file.service';

export interface FolderDTO {
  id: number;
  name: string;
  parentFolderId: number | null;
  subFolderIds: number[];
  fileIds: number[];
  permissions: {
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  };
}

// Alias for backward compatibility
export type Folder = FolderDTO;

export interface FolderContents {
  folders: FolderDTO[];
  files: FileDTO[];
}

@Injectable({
  providedIn: 'root'
})
export class FolderService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  createFolder(name: string, parentId: number | null): Observable<FolderDTO> {
    return this.http.post<FolderDTO>(`${this.apiUrl}/folders`, { name, parentFolderId: parentId });
  }

  getFolder(id: number): Observable<FolderDTO> {
    return this.http.get<FolderDTO>(`${this.apiUrl}/folders/${id}`);
  }

  getAllFolders(): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders`);
  }

  getFoldersByParent(parentId: number): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders/parent/${parentId}`);
  }

  updateFolder(id: number, name: string): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${id}`, { name });
  }

  deleteFolder(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/folders/${id}`);
  }

  getFolderContents(id: number | null): Observable<FolderContents> {
    if (id === null) {
      // For root folder, get all folders without a parent and their files
      return this.getAllFolders().pipe(
        map(folders => {
          const rootFolders = folders.filter(f => f.parentFolderId === null);
          return {
            folders: rootFolders,
            files: [] // Root level files are included in the folders' fileIds
          };
        })
      );
    } else {
      // For a specific folder, get its subfolders and files
      return forkJoin({
        folders: this.getFoldersByParent(id),
        files: this.http.get<FileDTO[]>(`${this.apiUrl}/files/folder/${id}`)
      });
    }
  }

  moveFolder(id: string, newParentId: string | null): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${id}/move`, { parentId: newParentId });
  }

  getFolderPath(id: number): Observable<FolderDTO[]> {
    // Get the folder and its parent hierarchy
    return this.getFolder(id).pipe(
      map(folder => {
        const path: FolderDTO[] = [folder];
        let current = folder;
        while (current.parentFolderId) {
          // Add parent folders to the path
          path.unshift(current);
          current = { ...current, parentFolderId: current.parentFolderId };
        }
        return path;
      })
    );
  }
}
