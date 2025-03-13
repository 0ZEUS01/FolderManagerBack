import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface RecentAccessDTO {
  id: number;
  name: string;
  type: 'FOLDER' | 'FILE';
  accessTime: string;
  accessType: string;
  itemId: number;
}

@Injectable({
  providedIn: 'root'
})
export class AccessHistoryService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  getRecentAccess(limit: number = 10): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent?limit=${limit}`);
  }

  getRecentFolders(limit: number = 5): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent/folders?limit=${limit}`);
  }

  getRecentFiles(limit: number = 5): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent/files?limit=${limit}`);
  }

  recordFolderAccess(folderId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/api/access-history/folder/${folderId}`, {});
  }

  recordFileAccess(fileId: number, accessType: 'FILE_OPEN' | 'FILE_DOWNLOAD'): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/api/access-history/file/${fileId}`, { accessType });
  }
} 