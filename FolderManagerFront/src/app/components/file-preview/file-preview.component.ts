import { Component, OnInit, Input, Output, EventEmitter, ElementRef, ViewChild } from '@angular/core';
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
  @Input() fileId?: number;
  @Input() fileName: string = '';
  @Input() contentType: string = '';
  @Input() fileType?: string;
  @Input() initialZoom: number = 1.0;
  @Input() filePath?: string;
  
  @Output() close = new EventEmitter<void>();
  @Output() fullscreenChange = new EventEmitter<boolean>();
  @Output() downloadRequested = new EventEmitter<number>();
  
  @ViewChild('previewContainer') previewContainer?: ElementRef;

  fileUrl: string = '';
  sanitizedUrl?: SafeResourceUrl;
  previewType: string = 'unknown';
  isFullscreen: boolean = false;
  isLoading: boolean = true;
  error: string | null = null;
  errorMessage: string = 'Failed to load preview. The file might be corrupted or in an unsupported format.';
  
  constructor(
    private fileService: FileService,
    private toastService: ToastService,
    private sanitizer: DomSanitizer
  ) {}
  
  ngOnInit(): void {
    if (!this.fileId) {
      this.error = "No file ID provided";
      this.isLoading = false;
      return;
    }
    
    this.setupPreview();
  }

  private setupPreview(): void {
    if (!this.fileId) {
      this.error = "No file ID provided";
      this.isLoading = false;
      return;
    }
    
    try {
      // Construct the file URL
      this.fileUrl = `${this.fileService.apiUrl}/${this.fileId}/content`;
      
      // Determine preview type
      this.determinePreviewType();
      
      // For some preview types, sanitize the URL
      if (this.previewType === 'pdf' || this.previewType === 'image') {
        this.sanitizedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.fileUrl);
      }
      
      this.isLoading = false;
    } catch (error) {
      this.error = "Error setting up preview";
      this.isLoading = false;
      this.toastService.error("Failed to set up file preview");
    }
  }

  private determinePreviewType(): void {
    if (!this.fileName || !this.contentType) {
      this.previewType = 'unknown';
      return;
    }
    
    // Get the extension from the filename
    const extension = this.getFileExtension(this.fileName).toLowerCase();

    // Use the FileService to determine preview type based on MIME type and extension
    const mimeType = this.contentType.toLowerCase();
    
    this.previewType = this.fileService.getPreviewType(mimeType, this.fileName);
  }

  private getFileExtension(fileName: string): string {
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) return '';
    return fileName.substring(lastDotIndex + 1);
  }
  
  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.fullscreenChange.emit(this.isFullscreen);
  }
  
  closePreview(): void {
    this.close.emit();
  }
  
  onImageFullscreenChange(isFullscreen: boolean): void {
    this.isFullscreen = isFullscreen;
    this.fullscreenChange.emit(isFullscreen);
  }
  
  downloadFile(): void {
    if (this.fileId) {
      this.downloadRequested.emit(this.fileId);
    }
  }
  
  retryPreview(): void {
    this.setupPreview();
  }
  
  onViewerError(): void {
    this.error = "Error loading preview";
    this.isLoading = false;
  }
  
  onViewerFullscreenChange(isFullscreen: boolean): void {
    this.isFullscreen = isFullscreen;
    this.fullscreenChange.emit(isFullscreen);
  }
} 