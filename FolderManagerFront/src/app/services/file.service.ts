import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FileDTO } from '../models/file.dto';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private apiUrl = `${environment.apiUrl}/api/files`;

  constructor(private http: HttpClient) {}

  uploadFile(file: File, folderId: number | null): Observable<FileDTO> {
    const formData = new FormData();
    formData.append('file', file);
    if (folderId !== null) {
      formData.append('folderId', folderId.toString());
    }
    return this.http.post<FileDTO>(`${this.apiUrl}/upload`, formData);
  }

  getFiles(folderId: number | null): Observable<FileDTO[]> {
    if (folderId === null) {
      return this.http.get<FileDTO[]>(`${this.apiUrl}/folder/root`);
    }
    return this.http.get<FileDTO[]>(`${this.apiUrl}/folder/${folderId}`);
  }

  downloadFile(fileId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${fileId}`, { responseType: 'blob' });
  }

  deleteFile(fileId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${fileId}`);
  }

  updateFile(fileId: number, name: string): Observable<FileDTO> {
    return this.http.put<FileDTO>(`${this.apiUrl}/${fileId}`, { name });
  }
}
