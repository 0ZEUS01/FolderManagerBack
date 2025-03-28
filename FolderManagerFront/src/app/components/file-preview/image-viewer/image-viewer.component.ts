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
  @Input() authenticatedImageUrl: string | SafeResourceUrl = '';
  
  @Output() error = new EventEmitter<void>();
  @Output() fullscreenChanged = new EventEmitter<boolean>();
  
  @ViewChild('imageContainer') imageContainer!: ElementRef<HTMLDivElement>;
  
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
  
  constructor(
    private sanitizer: DomSanitizer,
    private http: HttpClient
  ) {}
  
  ngOnInit(): void {
    this.zoom = this.initialZoom;
    
    if (!this.fileUrl) {
      this.loadError = true;
      this.error.emit();
      return;
    }
    
    console.log('Image viewer attempting to load file from URL:', this.fileUrl);
    
    // Always use the HTTP client to fetch the image with credentials
    this.fetchImageWithCredentials(this.fileUrl);
  }
  
  ngOnDestroy(): void {
    // Clean up blob URLs to prevent memory leaks
    if (this.authenticatedImageUrl && typeof this.authenticatedImageUrl === 'string' && this.authenticatedImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.authenticatedImageUrl.toString());
    }
  }
  
  fetchImageWithCredentials(url: string): void {
    this.isLoading = true;
    this.loadError = false;
    
    console.log('Fetching image with credentials from:', url);
    
    this.http.get(url, {
      responseType: 'blob',
      withCredentials: true,
      headers: new HttpHeaders({
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Expires': '0'
      })
    }).subscribe({
      next: (blob: Blob) => {
        const blobUrl = URL.createObjectURL(blob);
        console.log('Successfully created blob URL:', blobUrl);
        this.authenticatedImageUrl = blobUrl;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading image:', err);
        this.loadError = true;
        this.isLoading = false;
        this.error.emit();
      }
    });
  }
  
  onImageError(): void {
    console.error('Failed to load image:', this.authenticatedImageUrl);
    this.loadError = true;
    this.isLoading = false;
    this.error.emit();
  }
  
  getTransformStyle(): string {
    // Apply all transformations - scale, rotation, and translation
    return `scale(${this.zoom}) rotate(${this.rotation}deg) translate(${this.translateX / this.zoom}px, ${this.translateY / this.zoom}px)`;
  }
  
  onMouseDown(event: MouseEvent): void {
    this.isMoving = true;
    this.startX = event.clientX - this.translateX;
    this.startY = event.clientY - this.translateY;
    
    // Prevent default behavior to avoid text selection
    event.preventDefault();
  }
  
  onMouseMove(event: MouseEvent): void {
    if (!this.isMoving) return;
    
    this.translateX = event.clientX - this.startX;
    this.translateY = event.clientY - this.startY;
    
    // Prevent default behavior
    event.preventDefault();
  }
  
  onMouseUp(): void {
    this.isMoving = false;
  }
  
  onMouseLeave(): void {
    this.isMoving = false;
  }
  
  zoomIn(): void {
    this.zoom *= 1.2;
  }
  
  zoomOut(): void {
    this.zoom = Math.max(0.1, this.zoom / 1.2);
  }
  
  rotateLeft(): void {
    this.rotation -= 90;
  }
  
  rotateRight(): void {
    this.rotation += 90;
  }
  
  resetZoom(): void {
    this.zoom = 1.0;
    this.translateX = 0;
    this.translateY = 0;
    this.rotation = 0;
  }
  
  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.fullscreenChanged.emit(this.isFullscreen);
    
    if (this.isFullscreen) {
      // Request fullscreen for the image viewer
      const element = this.imageContainer?.nativeElement || document.documentElement;
      
      if (element.requestFullscreen) {
        element.requestFullscreen().catch(err => {
          console.error(`Error attempting to enable full-screen mode: ${err.message}`);
        });
      } else if ((element as any).mozRequestFullScreen) { /* Firefox */
        (element as any).mozRequestFullScreen();
      } else if ((element as any).webkitRequestFullscreen) { /* Chrome, Safari and Opera */
        (element as any).webkitRequestFullscreen();
      } else if ((element as any).msRequestFullscreen) { /* IE/Edge */
        (element as any).msRequestFullscreen();
      }
    } else {
      // Exit fullscreen
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(err => {
          console.error(`Error attempting to exit full-screen mode: ${err.message}`);
        });
      } else if ((document as any).mozCancelFullScreen) { /* Firefox */
        (document as any).mozCancelFullScreen();
      } else if ((document as any).webkitExitFullscreen) { /* Chrome, Safari and Opera */
        (document as any).webkitExitFullscreen();
      } else if ((document as any).msExitFullscreen) { /* IE/Edge */
        (document as any).msExitFullscreen();
      }
    }
  }
  
  ngAfterViewInit() {
    console.log('Image viewer initialized with URL:', this.authenticatedImageUrl);
    // If using HttpClient to load the image, make sure to handle errors
  }
} 