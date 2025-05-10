import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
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
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent?limit=${limit}`).pipe(
      map(items => this.filterShapefileComponents(items))
    );
  }

  getRecentFolders(limit: number = 5): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent/folders?limit=${limit}`);
  }

  getRecentFiles(limit: number = 5): Observable<RecentAccessDTO[]> {
    return this.http.get<RecentAccessDTO[]>(`${this.apiUrl}/api/access-history/recent/files?limit=${limit}`).pipe(
      map(files => this.filterShapefileComponents(files))
    );
  }

  recordFolderAccess(folderId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/api/access-history/folder/${folderId}`, {});
  }

  recordFileAccess(fileId: number, accessType: 'FILE_OPEN' | 'FILE_DOWNLOAD'): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/api/access-history/file/${fileId}`, { accessType });
  }

  /**
   * Filter out shapefile components other than .shp files from recent access items
   */
  private filterShapefileComponents(items: RecentAccessDTO[]): RecentAccessDTO[] {
    if (!items || items.length === 0) {
      return [];
    }
    
    const result: RecentAccessDTO[] = [];
    const fileItems = items.filter(item => item.type === 'FILE');
    const nonFileItems = items.filter(item => item.type !== 'FILE');
    
    // Process only file items - others go straight to result
    result.push(...nonFileItems);
    
    // Group shapefile components by base name
    const shapefileGroups = new Map<string, RecentAccessDTO[]>();
    
    for (const item of fileItems) {
      if (this.isShapefileComponent(item.name)) {
        const baseName = this.getShapefileBaseName(item.name);
        if (!shapefileGroups.has(baseName)) {
          shapefileGroups.set(baseName, []);
        }
        shapefileGroups.get(baseName)?.push(item);
      } else {
        // Non-shapefile files are added directly to the result
        result.push(item);
      }
    }
    
    // For each shapefile group, select a representative file (prioritize .shp)
    for (const [_, components] of shapefileGroups.entries()) {
      if (components.length === 0) continue;
      
      // Try to find the .shp file first, as it's the main file
      const shpFile = components.find(f => f.name.toLowerCase().endsWith('.shp'));
      
      if (shpFile) {
        result.push(shpFile);
      } else {
        // If no .shp file, use the first component
        result.push(components[0]);
      }
    }
    
    return result;
  }
  
  /**
   * Check if a file is a shapefile component
   */
  private isShapefileComponent(fileName: string): boolean {
    if (!fileName) return false;
    
    const extension = this.getFileExtension(fileName).toLowerCase();
    return ['shp', 'shx', 'dbf', 'prj', 'cpg', 'qix', 'qmd'].includes(extension);
  }
  
  /**
   * Get file extension
   */
  private getFileExtension(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return fileName.substring(lastDotIndex + 1);
  }
  
  /**
   * Get file base name (without extension)
   */
  private getShapefileBaseName(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
  }
} 