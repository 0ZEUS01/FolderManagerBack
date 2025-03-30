import { Component, OnInit, Input, Output, EventEmitter, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileService, FilePreviewDTO } from '../../services/file.service';
import { DomSanitizer, SafeResourceUrl, SafeUrl } from '@angular/platform-browser';
import { ImageViewerComponent } from './image-viewer/image-viewer.component';
import { PdfViewerComponent } from './pdf-viewer/pdf-viewer.component';
import { Subscription } from 'rxjs';
import { ToastService } from '../../services/toast.service';
import { TranslateModule } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { TextViewerComponent } from './text-viewer/text-viewer.component';
import { MapViewerComponent } from './map-viewer/map-viewer.component';
import { NgSwitch, NgSwitchCase, NgSwitchDefault, NgIf, NgClass } from '@angular/common';

@Component({
  selector: 'app-file-preview',
  standalone: true,
  imports: [
    CommonModule,
    ImageViewerComponent,
    PdfViewerComponent,
    TextViewerComponent,
    TranslateModule,
    NgSwitch,
    NgSwitchCase,
    NgSwitchDefault,
    NgIf,
    NgClass,
    MapViewerComponent
  ],
  templateUrl: './file-preview.component.html',
  styleUrls: ['./file-preview.component.scss']
})
export class FilePreviewComponent implements OnInit {
  @Input() fileUrl: string = '';
  @Input() fileName: string = '';
  @Input() fileType: string = '';
  @Input() fileId?: number;
  @Input() accessToken?: string;
  @Input() directFilePath: string = '';
  @Input() fullscreen: boolean = false;
  @Input() showToolbar: boolean = true;
  @Input() allowFullScreen: boolean = true;
  @Input() initialZoom: number = 1.0;
  @Input() mapConfig: any = {};
  
  @Output() closed = new EventEmitter<void>();
  @Output() fullscreenChange = new EventEmitter<boolean>();
  @Output() downloadRequested = new EventEmitter<number>();
  
  isLoading: boolean = true;
  error: boolean = false;
  errorMessage: string = 'Failed to load preview. The file might be corrupted or in an unsupported format.';
  isFullscreen: boolean = false;
  
  isPdfFile: boolean = false;
  isImageFile: boolean = false;
  isTextFile: boolean = false;
  
  public previewType: 'image' | 'pdf' | 'map' | 'text' | 'unknown' = 'unknown';
  public previewAvailable: boolean = false;
  public filePreview: FilePreviewDTO | null = null;
  public safeUrl: SafeResourceUrl | SafeUrl | null = null;
  
  public authenticatedTextUrl: string = '';
  
  private readonly apiUrl = environment.apiUrl;
  private subscriptions: Subscription[] = [];
  
  constructor(
    private fileService: FileService,
    private sanitizer: DomSanitizer,
    private toastService: ToastService,
    private http: HttpClient
  ) {}
  
  ngOnInit(): void {
    this.determineFileType();
    this.loadFile();
  }
  
  @HostListener('document:keydown.escape')
  handleEscKey() {
    if (this.isFullscreen) {
      this.toggleFullscreen();
    } else {
      this.closePreview();
    }
  }
  
  determineFileType(): void {
    const extension = this.fileName.split('.').pop()?.toLowerCase() || '';
    
    if (['pdf'].includes(extension)) {
      this.isPdfFile = true;
    } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(extension)) {
      this.isImageFile = true;
    } else if (['txt', 'md', 'json', 'xml', 'html', 'css', 'js'].includes(extension)) {
      this.isTextFile = true;
    }
  }
  
  loadFile(): void {
    this.isLoading = true;
    this.error = false;
    
    if (!this.fileId || !this.fileName) {
      this.handleError('No file selected or missing filename');
      return;
    }
    
    this.determinePreviewType();
    
    this.previewAvailable = this.previewType !== 'unknown';
    
    if (!this.previewAvailable) {
      this.handleError('This file type cannot be previewed');
      return;
    }
    
    try {
      // Always use the API endpoint for secure file access
      const apiFileUrl = `${this.apiUrl}/api/files/${this.fileId}/content`;
      this.fileUrl = apiFileUrl;
      
      // For text files, set the authenticatedTextUrl
      if (this.previewType === 'text') {
        this.authenticatedTextUrl = this.fileUrl;
      }
      
      console.log('Preview URL:', this.fileUrl);
      console.log('Preview type:', this.previewType);
      
      this.isLoading = false;
    } catch (error) {
      console.error('Error generating file path:', error);
      this.handleError('Unable to generate file path for preview');
    }
  }
  
  determinePreviewType(): void {
    if (!this.fileId || !this.fileName) return;
    
    const fileName = this.fileName;
    const mimeType = this.fileType;
    
    console.log('File preview component - determining type for:', fileName);
    console.log('File preview component - MIME type:', mimeType);
    
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    console.log('File preview component - extension:', extension);
    
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) {
      this.previewType = 'image';
      return;
    } 
    
    if (extension === 'pdf') {
      this.previewType = 'pdf';
      return;
    }
    
    if (extension === 'shp' || extension === 'geojson') {
      this.previewType = 'map';
      return;
    }
    
    if (mimeType.startsWith('text/') || 
        ['txt', 'md', 'json', 'xml', 'html', 'css', 'js'].includes(extension)) {
      this.previewType = 'text';
      return;
    }
    
    this.previewType = 'unknown';
    console.log('Final preview type:', this.previewType);
    
    if (this.previewType === 'unknown') {
      this.error = true;
      this.errorMessage = 'This file type cannot be previewed.';
    }
  }
  
  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.fullscreenChange.emit(this.isFullscreen);
    console.log('Toggled fullscreen mode:', this.isFullscreen);
  }
  
  closePreview(): void {
    console.log('Closing preview component');
    this.closed.emit();
  }
  
  onViewerFullscreenChange(isFullscreen: boolean): void {
    this.isFullscreen = isFullscreen;
    this.fullscreenChange.emit(isFullscreen);
    console.log('Image viewer fullscreen changed:', isFullscreen);
  }
  
  downloadFile(): void {
    if (this.fileId) {
      this.downloadRequested.emit(this.fileId);
      this.fileService.downloadFile(this.fileId)
        .subscribe({
          next: (response) => {
            const blob = response.data;
            
            // Get the appropriate filename
            let fileName = this.fileName;
            
            // Use filename from response headers if available
            if (response.filename) {
              fileName = response.filename;
            } else if (this.isShapefileComponent(this.fileName)) {
              // For shapefiles, use the base name for the zip
              const baseName = this.getFileBaseName(this.fileName);
              fileName = `${baseName}.zip`;
            }
            
            // Create a download link
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            this.toastService.show('File downloaded successfully', 'success');
          },
          error: (err) => {
            console.error('Download error:', err);
            this.toastService.show('Failed to download file', 'error');
          }
        });
    } else if (this.fileUrl) {
      // Direct download via URL if no fileId is available
      const link = document.createElement('a');
      link.href = this.fileUrl;
      link.download = this.fileName || 'download';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
  
  // Helper method to check if a file is a shapefile component
  private isShapefileComponent(fileName: string): boolean {
    if (!fileName) return false;
    
    const extension = this.getFileExtension(fileName).toLowerCase();
    return ['shp', 'shx', 'dbf', 'prj', 'cpg'].includes(extension);
  }
  
  // Get file extension
  private getFileExtension(fileName: string): string {
    const parts = fileName.split('.');
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }
  
  // Get file base name (without extension)
  private getFileBaseName(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex > 0 ? fileName.substring(0, lastDotIndex) : fileName;
  }
  
  retryPreview(): void {
    this.loadFile();
  }
  
  onViewerError(): void {
    this.error = true;
    this.errorMessage = 'Failed to load the file preview.';
    this.isLoading = false;
  }
  
  private handleError(message: string): void {
    this.error = true;
    this.errorMessage = message;
    this.isLoading = false;
  }

  getPreviewComponent(): any {
    switch (this.previewType) {
      case 'image':
        return ImageViewerComponent;
      case 'pdf':
        return PdfViewerComponent;
      case 'text':
        return TextViewerComponent;
      case 'map':
        return MapViewerComponent;
      default:
        return null;
    }
  }
} 