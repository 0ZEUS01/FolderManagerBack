import { Component, OnInit, Input, Output, EventEmitter, ElementRef, ViewChild, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SafeResourceUrl, SafeUrl, DomSanitizer } from '@angular/platform-browser';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-image-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './image-viewer.component.html',
  styleUrls: ['./image-viewer.component.scss']
})
export class ImageViewerComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() fileUrl: string = '';
  @Input() fileName: string = '';
  @Input() directFilePath: string = '';
  @Input() withCredentials: boolean = true;
  @Input() initialZoom: number = 1.0;
  
  @Output() error = new EventEmitter<void>();
  @Output() fullscreenChanged = new EventEmitter<boolean>();
  
  @ViewChild('imageContainer') imageContainer!: ElementRef<HTMLDivElement>;
  
  authenticatedImageUrl: SafeResourceUrl | null = null;
  zoom: number = 1.0;
  rotation: number = 0;
  isMoving: boolean = false;
  startX: number = 0;
  startY: number = 0;
  translateX: number = 0;
  translateY: number = 0;
  isLoading: boolean = true;
  loadError: boolean = false;
  isFullscreen: boolean = false;
  errorMessage: string = '';
  
  constructor(
    private sanitizer: DomSanitizer,
    private http: HttpClient
  ) {}
  
  ngOnInit(): void {
    this.zoom = this.initialZoom;
    console.log('Image viewer initialized with:', {
      fileUrl: this.fileUrl,
      directFilePath: this.directFilePath,
      fileName: this.fileName
    });
    
    if (this.directFilePath) {
      // Try direct file path first
      this.loadDirectFile();
    } else if (this.fileUrl) {
      // Fall back to URL if no direct path
      this.loadImage();
    } else {
      this.handleError('No file path or URL provided');
    }
  }
  
  ngAfterViewInit(): void {
    // Component initialized
  }
  
  ngOnDestroy(): void {
    // Clean up blob URLs to prevent memory leaks
    if (this.authenticatedImageUrl && typeof this.authenticatedImageUrl === 'string' && this.authenticatedImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.authenticatedImageUrl.toString());
    }
  }
  
  private handleError(message: string): void {
    console.error('Image viewer error:', message);
    this.errorMessage = message;
    this.loadError = true;
    this.isLoading = false;
    this.error.emit();
  }
  
  private loadDirectFile(): void {
    this.isLoading = true;
    this.loadError = false;
    this.authenticatedImageUrl = null;

    if (!this.directFilePath) {
      this.handleError('No direct file path provided');
      return;
    }

    this.http.get(this.directFilePath, {
      responseType: 'blob',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (blob: Blob) => {
        const blobUrl = URL.createObjectURL(blob);
        this.authenticatedImageUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading image:', err);
        if (this.fileUrl) {
          console.log('Falling back to fileUrl');
          this.loadImage();
        } else {
          this.handleError('Failed to load image');
        }
      }
    });
  }
  
  private loadImage(): void {
    this.isLoading = true;
    this.loadError = false;
    this.authenticatedImageUrl = null;
    
    if (!this.fileUrl) {
      this.handleError('No file URL provided');
      return;
    }
    
    this.http.get(this.fileUrl, {
      responseType: 'blob',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (blob: Blob) => {
        const blobUrl = URL.createObjectURL(blob);
        this.authenticatedImageUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
      },
      error: (err) => {
        console.error('Error loading image:', err);
        this.handleError('Failed to load image');
      }
    });
  }
  
  retryLoad(): void {
    if (this.directFilePath) {
      this.loadDirectFile();
    } else if (this.fileUrl) {
      this.loadImage();
    }
  }
  
  onImageLoad(): void {
    console.log('Image loaded successfully');
    this.isLoading = false;
  }
  
  onImageError(): void {
    this.handleError('Failed to display image');
  }
  
  getTransformStyle(): string {
    return `scale(${this.zoom}) rotate(${this.rotation}deg) translate(${this.translateX / this.zoom}px, ${this.translateY / this.zoom}px)`;
  }
  
  onMouseDown(event: MouseEvent): void {
    this.isMoving = true;
    this.startX = event.clientX - this.translateX;
    this.startY = event.clientY - this.translateY;
    event.preventDefault();
  }
  
  onMouseMove(event: MouseEvent): void {
    if (!this.isMoving) return;
    this.translateX = event.clientX - this.startX;
    this.translateY = event.clientY - this.startY;
    event.preventDefault();
  }
  
  onMouseUp(): void {
    this.isMoving = false;
  }
  
  onMouseLeave(): void {
    this.isMoving = false;
  }
}