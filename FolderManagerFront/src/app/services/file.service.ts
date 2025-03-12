import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FileDTO } from '../shared/models/file.dto';

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private readonly apiUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) { }

  uploadFile(file: File, folderId: number | null): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId !== null) {
      formData.append('folderId', folderId.toString());
    }

    const req = new HttpRequest('POST', `${this.apiUrl}/files/upload`, formData, {
      reportProgress: true
    });

    return this.http.request(req);
  }

  getFile(id: number): Observable<FileDTO> {
    return this.http.get<FileDTO>(`${this.apiUrl}/files/${id}`);
  }

  getFileMetadata(id: number): Observable<FileDTO> {
    return this.http.get<FileDTO>(`${this.apiUrl}/files/${id}/metadata`);
  }

  getFilesByFolder(folderId: number | null): Observable<FileDTO[]> {
    const url = folderId === null ? 
      `${this.apiUrl}/files/root` : 
      `${this.apiUrl}/files/folder/${folderId}`;
    return this.http.get<FileDTO[]>(url);
  }

  deleteFile(fileId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/files/${fileId}`);
  }

  downloadFile(fileId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/files/${fileId}/download`, {
      responseType: 'blob'
    });
  }
}
