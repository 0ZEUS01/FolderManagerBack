import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { FileDTO } from '../models/file.dto';
import { environment } from '../../environments/environment';
import { map, catchError, tap } from 'rxjs/operators';
import { ToastService } from '../services/toast.service';

export interface FilePreviewDTO {
  id: number;
  name: string;
  size: number;
  type: string;
  previewAvailable: boolean;
  previewType: string;
  url: string;
  thumbnailUrl?: string;
}

export interface GeoJsonData {
  type: 'FeatureCollection' | 'Feature' | 'Point' | 'MultiPoint' | 'LineString' | 'MultiLineString' | 'Polygon' | 'MultiPolygon' | 'GeometryCollection';
  features: any[];
}

export interface ShapefileMetadata {
  name: string;
  description?: string;
  projectionInfo?: string;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  layerCount: number;
  attributeFields: string[];
  featureCount?: number;
  geometryType?: string;
  crs?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FileService {
  private apiUrl = `${environment.apiUrl}/api/files`;
  private uploadedFilesPath = environment.uploadedFilesPath || '/uploaded_files';

  constructor(private http: HttpClient, private toastService: ToastService) {}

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

  downloadFile(fileId: number): Observable<any> {
    console.log('Downloading file with ID:', fileId);
    return this.http.get(`${this.apiUrl}/${fileId}`, {
      responseType: 'blob',
      observe: 'response',
      withCredentials: true
    }).pipe(
      map(response => {
        const blob = response.body;
        const headers = response.headers;
        console.log('Downloaded file size:', blob?.size, 'bytes');
        console.log('Response headers:', headers);
        
        // Extract content-disposition header if present
        const contentDisposition = headers.get('content-disposition');
        let filename = '';
        
        if (contentDisposition) {
          // Extract filename from content-disposition
          const matches = /filename="([^"]+)"/.exec(contentDisposition);
          if (matches && matches.length > 1) {
            filename = matches[1];
            console.log('Extracted filename from headers:', filename);
          }
        }
        
        return {
          data: blob,
          filename,
          headers
        };
      }),
      catchError(error => {
        console.error('Error downloading file:', error);
        this.toastService.show('Error downloading file', 'error');
        throw error;
      })
    );
  }

  getFileContent(fileId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${fileId}/content`, {
      responseType: 'blob',
      withCredentials: true
    });
  }

  deleteFile(fileId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${fileId}`);
  }

  updateFile(fileId: number, name: string): Observable<FileDTO> {
    return this.http.put<FileDTO>(`${this.apiUrl}/${fileId}`, { name });
  }
  
  // Get the direct file path for preview
  getDirectFilePath(fileId: number, fileName: string): string {
    // Construct the path to the file in the uploaded_files directory
    return `${this.uploadedFilesPath}/${fileId}/${fileName}`;
  }
  
  // File preview methods
  getFilePreview(fileId: number): Observable<FilePreviewDTO> {
    return this.http.get<FilePreviewDTO>(`${this.apiUrl}/${fileId}/preview`, {
      withCredentials: true
    })
      .pipe(
        map(preview => {
          // Add additional validation for PDF content
          if (preview.previewType === 'pdf') {
            // Ensure URL is properly formed for PDF content to avoid binary content issues
            preview.url = `${this.apiUrl}/${fileId}/content?t=${new Date().getTime()}`;
          }
          return preview;
        }),
        catchError(error => {
          console.error('Error getting file preview:', error);
          this.toastService.show('Error retrieving file preview', 'error');
          throw error;
        })
      );
  }
  
  // GeoJSON methods for Shapefile processing
  getGeoJsonData(fileId: number): Observable<GeoJsonData> {
    if (!fileId && fileId !== 0) {
      console.error('[FileService] getGeoJsonData: File ID is required');
      return throwError(() => new Error('File ID is required'));
    }
    
    console.log(`[FileService] Requesting GeoJSON data for file ID: ${fileId}`);
    
    return this.http.get<GeoJsonData>(`${this.apiUrl}/${fileId}/geo`, {
      withCredentials: true
    }).pipe(
      tap(data => {
        console.log(`[FileService] Received GeoJSON data for file ID: ${fileId}`);
        console.log(`[FileService] GeoJSON type: ${data.type}`);
        console.log(`[FileService] GeoJSON features count: ${data.features?.length || 0}`);
      }),
      catchError(error => {
        console.error(`[FileService] Error fetching GeoJSON data for file ID: ${fileId}`, error);
        return throwError(() => error);
      })
    );
  }
  
  getShapefileMetadata(fileId: number): Observable<ShapefileMetadata> {
    if (!fileId && fileId !== 0) {
      console.error('[FileService] getShapefileMetadata: File ID is required');
      return throwError(() => new Error('File ID is required'));
    }
    
    console.log(`[FileService] Requesting shapefile metadata for file ID: ${fileId}`);
    
    return this.http.get<ShapefileMetadata>(`${this.apiUrl}/${fileId}/geo/metadata`, {
      withCredentials: true
    }).pipe(
      tap(metadata => {
        console.log(`[FileService] Received shapefile metadata for file ID: ${fileId}`);
        console.log(`[FileService] Shapefile name: ${metadata.name}`);
        console.log(`[FileService] Geometry type: ${metadata.geometryType || 'unknown'}`);
      }),
      catchError(error => {
        console.error(`[FileService] Error fetching shapefile metadata for file ID: ${fileId}`, error);
        return throwError(() => error);
      })
    );
  }
  
  getShapefileAttributes(fileId: number): Observable<any[]> {
    if (!fileId && fileId !== 0) {
      return throwError(() => new Error('File ID is required'));
    }
    
    return this.http.get<any[]>(`${this.apiUrl}/${fileId}/geo/attributes`, {
      withCredentials: true
    });
  }
  
  getShapefileBounds(fileId: number): Observable<any> {
    if (!fileId && fileId !== 0) {
      return throwError(() => new Error('File ID is required'));
    }
    
    return this.http.get<any>(`${this.apiUrl}/${fileId}/geo/bounds`, {
      withCredentials: true
    });
  }
  
  // Utility method to determine if a file can be previewed
  canPreview(mimeType: string): boolean {
    console.log('canPreview checking mime type:', mimeType);
    
    // Image types - handle more specific image types
    if (
      mimeType.startsWith('image/') ||
      mimeType === 'application/octet-stream' // Some images might have this generic type
    ) {
      return true;
    }
    
    // PDF
    if (
      mimeType === 'application/pdf' ||
      mimeType === 'application/x-pdf'
    ) {
      return true;
    }
    
    // GeoJSON/Shapefile
    if (
      mimeType === 'application/geo+json' || 
      mimeType === 'application/x-esri-shape'
    ) {
      return true;
    }
    
    // Text files
    if (
      mimeType === 'text/plain' ||
      mimeType === 'text/html' ||
      mimeType === 'text/css' ||
      mimeType === 'text/javascript' ||
      mimeType === 'application/json' ||
      mimeType === 'application/xml' ||
      mimeType === 'text/csv' ||
      mimeType === 'text/markdown'
    ) {
      return true;
    }
    
    return false;
  }
  
  // Utility method to get file extension from filename
  private getFileExtension(fileName: string): string {
    return fileName.split('.').pop() || '';
  }
  
  // Utility method to get the appropriate preview type based on mimetype
  getPreviewType(mimeType: string, fileName: string = ''): 'image' | 'pdf' | 'map' | 'text' | 'unknown' {
    console.log('getPreviewType checking:', mimeType, fileName);
    
    // Determine file extension if available
    const extension = fileName ? this.getFileExtension(fileName).toLowerCase() : '';
    
    // Image types
    if (mimeType.startsWith('image/')) {
      return 'image';
    }
    
    // PDF
    if (mimeType === 'application/pdf' || mimeType === 'application/x-pdf') {
      return 'pdf';
    }
    
    // Use extension-based detection as fallback
    if (extension === 'pdf') {
      return 'pdf';
    }
    
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) {
      return 'image';
    }
    
    // GeoJSON/Shapefile
    if (
      mimeType === 'application/geo+json' || 
      mimeType === 'application/x-esri-shape'
    ) {
      return 'map';
    }
    
    // For octet-stream, check extension
    if (mimeType === 'application/octet-stream') {
      if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) {
        return 'image';
      }
      if (extension === 'pdf') {
        return 'pdf';
      }
      if (extension === 'shp' || extension === 'geojson') {
        return 'map';
      }
    }
    
    // Text files
    if (
      mimeType === 'text/plain' ||
      mimeType === 'text/html' ||
      mimeType === 'text/css' ||
      mimeType === 'text/javascript' ||
      mimeType === 'application/json' ||
      mimeType === 'application/xml' ||
      mimeType === 'text/csv' ||
      mimeType === 'text/markdown'
    ) {
      return 'text';
    }
    
    // Check extensions for common text files if mime type is generic
    if (mimeType === 'application/octet-stream') {
      const textExtensions = ['txt', 'html', 'htm', 'css', 'js', 'json', 'xml', 'csv', 'md'];
      if (extension && textExtensions.includes(extension)) {
        return 'text';
      }
    }
    
    console.log('Unable to determine preview type, returning unknown');
    return 'unknown';
  }

  // Find shapefile component with specific extension
  findShapefileComponent(fileId: number, extension: string = 'shp'): Observable<number> {
    if (!fileId && fileId !== 0) {
      console.error('[FileService] findShapefileComponent: File ID is required');
      return throwError(() => new Error('File ID is required'));
    }
    
    console.log(`[FileService] Requesting shapefile component with extension '${extension}' for file ID: ${fileId}`);
    
    return this.http.get<number>(`${this.apiUrl}/${fileId}/shapefile/find-component?extension=${extension}`, {
      withCredentials: true
    }).pipe(
      tap(componentId => {
        console.log(`[FileService] Found ${extension} component with ID: ${componentId} for file ID: ${fileId}`);
      }),
      catchError(error => {
        console.error(`[FileService] Error finding ${extension} component for file ID: ${fileId}`, error);
        console.error(`[FileService] Error status: ${error.status}, message: ${error.message}`);
        return throwError(() => error);
      })
    );
  }
}
