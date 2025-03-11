import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  path: string[];
}

@Injectable({
  providedIn: 'root'
})
export class FolderService {
  private apiUrl = `${environment.apiUrl}/api/folders`;

  constructor(private http: HttpClient) {}

  getFolder(id: string): Observable<Folder> {
    return this.http.get<Folder>(`${this.apiUrl}/${id}`);
  }

  getFolderContents(id: string | null): Observable<{ folders: Folder[], files: any[] }> {
    const url = id ? `${this.apiUrl}/${id}/contents` : `${this.apiUrl}/root/contents`;
    return this.http.get<{ folders: Folder[], files: any[] }>(url);
  }

  createFolder(name: string, parentId: string | null): Observable<Folder> {
    return this.http.post<Folder>(this.apiUrl, { name, parentId });
  }

  updateFolder(id: string, name: string): Observable<Folder> {
    return this.http.put<Folder>(`${this.apiUrl}/${id}`, { name });
  }

  deleteFolder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  moveFolder(id: string, newParentId: string | null): Observable<Folder> {
    return this.http.put<Folder>(`${this.apiUrl}/${id}/move`, { parentId: newParentId });
  }

  getFolderPath(id: string): Observable<Folder[]> {
    return this.http.get<Folder[]>(`${this.apiUrl}/${id}/path`);
  }
}
