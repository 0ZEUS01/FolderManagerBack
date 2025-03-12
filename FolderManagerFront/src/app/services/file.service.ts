import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface FileDTO {
  id: string;
  name: string;
  contentType: string;
  size: number;
  folderId: string;
  createdAt: string;
  updatedAt: string;
}

// Alias for backward compatibility
export type FileMetadata = FileDTO;

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  uploadFile(file: File, folderId: string | null): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    const req = new HttpRequest('POST', `${this.apiUrl}/files/upload`, formData, {
      reportProgress: true
    });

    return this.http.request(req);
  }

  getFile(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/files/${id}`, { responseType: 'blob' });
  }

  getFileMetadata(id: string): Observable<FileDTO> {
    return this.http.get<FileDTO>(`${this.apiUrl}/files/metadata/${id}`);
  }

  getFilesByFolder(folderId: string): Observable<FileDTO[]> {
    return this.http.get<FileDTO[]>(`${this.apiUrl}/files/folder/${folderId}`);
  }

  deleteFile(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/files/${id}`);
  }
}
