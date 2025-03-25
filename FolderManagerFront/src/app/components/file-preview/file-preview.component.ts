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

@Component({
  selector: 'app-file-preview',
  standalone: true,
  imports: [
    CommonModule,
    ImageViewerComponent,
    PdfViewerComponent,
    TranslateModule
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
      this.directFilePath = this.fileService.getDirectFilePath(this.fileId, this.fileName);
      
      const apiFileUrl = `${this.apiUrl}/api/files/${this.fileId}/content`;
      this.fileUrl = apiFileUrl;
      
      console.log('Preview URL:', this.fileUrl);
      console.log('Direct file path:', this.directFilePath);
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
      console.log('Setting preview type to image based on extension');
      return;
    } 
    
    if (extension === 'pdf') {
      this.previewType = 'pdf';
      console.log('Setting preview type to pdf based on extension');
      return;
    }
    
    if (extension === 'shp' || extension === 'geojson') {
      this.previewType = 'map';
      console.log('Setting preview type to map based on extension');
      return;
    }
    
    if (mimeType.startsWith('image/')) {
      this.previewType = 'image';
    } else if (mimeType === 'application/pdf' || mimeType === 'application/x-pdf') {
      this.previewType = 'pdf';
    } else if (
      mimeType === 'application/geo+json' || 
      mimeType === 'application/x-esri-shape'
    ) {
      this.previewType = 'map';
    } else if (
      mimeType === 'text/plain' ||
      mimeType === 'text/html' ||
      mimeType === 'text/css' ||
      mimeType === 'text/javascript' ||
      mimeType === 'application/json' ||
      mimeType === 'application/xml' ||
      mimeType === 'text/csv' ||
      mimeType === 'text/markdown'
    ) {
      this.previewType = 'text';
    }
    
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
          next: () => {
            this.toastService.show('File download started', 'success');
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
} 