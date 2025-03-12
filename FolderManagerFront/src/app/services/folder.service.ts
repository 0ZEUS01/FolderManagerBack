import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from '../shared/models/file.dto';
import { FolderDTO } from '../shared/models/folder.dto';

export interface FolderContents {
  folders: FolderDTO[];
  files: FileDTO[];
}

@Injectable({
  providedIn: 'root'
})
export class FolderService {
  private readonly apiUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) { }

  createFolder(name: string, parentId: number | null): Observable<FolderDTO> {
    return this.http.post<FolderDTO>(`${this.apiUrl}/folders`, { name, parentId });
  }

  getFolder(id: number): Observable<FolderDTO> {
    return this.http.get<FolderDTO>(`${this.apiUrl}/folders/${id}`);
  }

  getAllFolders(): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders`);
  }

  getFoldersByParent(parentId: number | null): Observable<FolderDTO[]> {
    const url = parentId === null ? `${this.apiUrl}/folders/root` : `${this.apiUrl}/folders/${parentId}/children`;
    return this.http.get<FolderDTO[]>(url);
  }

  updateFolder(folderId: number, name: string): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${folderId}`, { name });
  }

  deleteFolder(folderId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/folders/${folderId}`);
  }

  getFolderContents(folderId: number): Observable<FolderContents> {
    return this.http.get<FolderContents>(`${this.apiUrl}/folders/${folderId}/contents`);
  }

  moveFolder(id: number, newParentId: number | null): Observable<FolderDTO> {
    return this.http.put<FolderDTO>(`${this.apiUrl}/folders/${id}/move`, { parentId: newParentId });
  }

  getFolderPath(folderId: number): Observable<FolderDTO[]> {
    return this.http.get<FolderDTO[]>(`${this.apiUrl}/folders/${folderId}/path`);
  }
}
