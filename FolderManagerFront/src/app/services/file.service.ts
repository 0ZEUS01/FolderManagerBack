import { Injectable } from '@angular/core';
import { HttpClient, HttpEventType, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface FileMetadata {
  id: string;
  name: string;
  size: number;
  contentType: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private apiUrl = `${environment.apiUrl}/api/files`;

  constructor(private http: HttpClient) { }

  getFiles(folderId: number): Observable<FileMetadata[]> {
    return this.http.get<FileMetadata[]>(`${this.apiUrl}/folder/${folderId}`);
  }

  getFile(id: number): Observable<FileMetadata> {
    return this.http.get<FileMetadata>(`${this.apiUrl}/${id}`);
  }

  uploadFile(file: Blob, folderId: string | null, onProgress?: (progress: number) => void): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    return this.http.post<any>(this.apiUrl + '/upload', formData, {
      reportProgress: true,
      observe: 'events'
    });
  }

  downloadFile(fileId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/download/${fileId}`, {
      responseType: 'blob'
    });
  }

  deleteFile(fileId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${fileId}`);
  }

  moveFile(id: number, newFolderId: number): Observable<FileMetadata> {
    return this.http.put<FileMetadata>(`${this.apiUrl}/${id}/move/${newFolderId}`, {});
  }

  updateFile(id: number, file: FileMetadata): Observable<FileMetadata> {
    return this.http.put<FileMetadata>(`${this.apiUrl}/${id}`, file);
  }

  getFileMetadata(fileId: string): Observable<FileMetadata> {
    return this.http.get<FileMetadata>(`${this.apiUrl}/${fileId}`);
  }
}
