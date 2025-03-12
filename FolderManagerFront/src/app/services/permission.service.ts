import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

interface Permission {
  userId?: number;
  entityId?: number;
  folderId: number;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private apiUrl = `${environment.apiUrl}/api/permissions`;

  constructor(private http: HttpClient) { }

  getUserPermissions(folderId: number): Observable<Permission[]> {
    return this.http.get<Permission[]>(`${this.apiUrl}/user/${folderId}`);
  }

  getEntityPermissions(folderId: number): Observable<Permission[]> {
    return this.http.get<Permission[]>(`${this.apiUrl}/entity/${folderId}`);
  }

  addUserPermission(permission: Permission): Observable<Permission> {
    return this.http.post<Permission>(`${this.apiUrl}/user`, permission);
  }

  addEntityPermission(permission: Permission): Observable<Permission> {
    return this.http.post<Permission>(`${this.apiUrl}/entity`, permission);
  }

  updateUserPermission(permission: Permission): Observable<Permission> {
    return this.http.put<Permission>(`${this.apiUrl}/user/${permission.folderId}/${permission.userId}`, permission);
  }

  updateEntityPermission(permission: Permission): Observable<Permission> {
    return this.http.put<Permission>(`${this.apiUrl}/entity/${permission.folderId}/${permission.entityId}`, permission);
  }

  removeUserPermission(folderId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/user/${folderId}/${userId}`);
  }

  removeEntityPermission(folderId: number, entityId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/entity/${folderId}/${entityId}`);
  }
}
