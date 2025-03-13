import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from '../shared/models/file.dto';

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  uploadFile(file: File, folderId: number | null): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId !== null) {
      formData.append('folderId', folderId.toString());
    }

    const req = new HttpRequest('POST', `${this.apiUrl}/api/files/upload`, formData, {
      reportProgress: true
    });

    return this.http.request(req);
  }

  getFile(id: number): Observable<FileDTO> {
    return this.http.get<FileDTO>(`${this.apiUrl}/api/files/${id}`);
  }

  getFileMetadata(id: number): Observable<FileDTO> {
    return this.http.get<FileDTO>(`${this.apiUrl}/api/files/${id}/metadata`);
  }

  getFilesByFolder(folderId: number | null): Observable<FileDTO[]> {
    const url = folderId === null ? 
      `${this.apiUrl}/api/files/folder/root` : 
      `${this.apiUrl}/api/files/folder/${folderId}`;
    return this.http.get<FileDTO[]>(url);
  }

  deleteFile(fileId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/files/${fileId}`);
  }

  downloadFile(fileId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/api/files/${fileId}/download`, {
      responseType: 'blob'
    });
  }

  getFiles(folderId: number | null): Observable<FileDTO[]> {
    const url = folderId ? `${this.apiUrl}/api/files/folder/${folderId}` : `${this.apiUrl}/api/files/folder/root`;
    return this.http.get<FileDTO[]>(url);
  }
}
