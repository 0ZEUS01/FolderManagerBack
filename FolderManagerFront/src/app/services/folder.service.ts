import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from './file.service';

export interface FolderDTO {
  id: string;
  name: string;
  parentFolderId: string | null;
  createdAt: string;
  updatedAt: string;
  permissions: {
    canRead: boolean;
    canWrite: boolean;
    canDelete: boolean;
    canShare: boolean;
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

  createFolder(name: string, parentId: string | null): Observable<FolderDTO> {
    return this.http.post<FolderDTO>(`${this.apiUrl}/folders`, { name, parentId });
  }

  getFolder(id: string): Observable<FolderDTO> {
    return this.http.get<FolderDTO>(`${this.apiUrl}/folders/${id}`);
  }

  getAllFolders(): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders`);
  }

  getFoldersByParent(parentId: string): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders/parent/${parentId}`);
  }

  updateFolder(id: string, name: string): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${id}`, { name });
  }

  deleteFolder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/folders/${id}`);
  }

  getFolderContents(id: string | null): Observable<FolderContents> {
    const url = id ? `${this.apiUrl}/folders/${id}/contents` : `${this.apiUrl}/folders/root/contents`;
    return this.http.get<FolderContents>(url);
  }

  moveFolder(id: string, newParentId: string | null): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${id}/move`, { parentId: newParentId });
  }

  getFolderPath(id: string): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders/${id}/path`);
  }
}
