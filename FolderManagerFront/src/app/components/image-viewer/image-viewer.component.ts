import { Component, Input, OnInit, OnChanges, SimpleChanges, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ToastService } from '../../services/toast.service';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-image-viewer',
  templateUrl: './image-viewer.component.html',
  styleUrls: ['./image-viewer.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class ImageViewerComponent implements OnInit, OnChanges, AfterViewInit {
  @Input() fileUrl: string = '';
  @Input() fileName: string = '';
  @Input() directFilePath: string = '';
  @Input() withCredentials: boolean = true;

  @ViewChild('imageContainer') imageContainer!: ElementRef;
  @ViewChild('imageElement') imageElement!: ElementRef;

  public imageSrc: string = '';
  public loading: boolean = true;
  public error: boolean = false;
  public isZoomed: boolean = false;
  public scale: number = 1;
  public rotation: number = 0;

  constructor(
    private http: HttpClient,
    private toastService: ToastService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.loadImage();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['fileUrl'] && !changes['fileUrl'].firstChange) || 
        (changes['directFilePath'] && !changes['directFilePath'].firstChange)) {
      this.loadImage();
    }
  }

  ngAfterViewInit(): void {
    if (this.imageContainer && this.imageElement) {
      this.applyTransform();
    }
  }

  loadImage(): void {
    this.loading = true;
    this.error = false;
    this.scale = 1;
    this.rotation = 0;
    this.isZoomed = false;

    // First try to load from direct file path if provided
    if (this.directFilePath) {
      try {
        // Create a URL to the file on the local file system
        this.imageSrc = `file://${this.directFilePath}`;
        console.log('Loading image from direct path:', this.imageSrc);
        // Loading state will be updated by the onImageLoaded method
        return;
      } catch (error) {
        console.error('Error loading image from direct path:', error);
        // Fall back to fileUrl
      }
    }

    // If directFilePath is not available or failed, use fileUrl
    if (!this.fileUrl) {
      this.error = true;
      this.loading = false;
      return;
    }

    // For local or directly accessible images
    if (this.fileUrl.startsWith('data:') || this.fileUrl.startsWith('blob:')) {
      this.imageSrc = this.fileUrl;
      // Loading and error states will be handled by image events
      return;
    }

    // For images requiring authentication
    this.http.get(this.fileUrl, {
      responseType: 'blob',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        this.imageSrc = url;
        // Loading state will be updated by the onImageLoaded method
      },
      error: (err) => {
        console.error('Error loading image:', err);
        this.error = true;
        this.loading = false;
        this.toastService.showError('Failed to load image. Please try again later.');
      }
    });
  }

  onImageLoaded(): void {
    this.loading = false;
    this.error = false;
    // Reset transform after the image is loaded
    setTimeout(() => this.resetZoom(), 0);
  }

  onImageError(): void {
    this.error = true;
    this.loading = false;
    this.toastService.showError('Failed to load image. The file might be corrupted or in an unsupported format.');
  }

  reloadImage(): void {
    this.loadImage();
  }

  toggleZoom(): void {
    if (this.isZoomed) {
      this.resetZoom();
    } else {
      this.zoomIn(2); // Zoom to 2x on first click
    }
  }

  zoomIn(amount = 0.2): void {
    this.scale = Math.min(5, this.scale + amount);
    this.isZoomed = this.scale > 1;
    this.applyTransform();
  }

  zoomOut(amount = 0.2): void {
    this.scale = Math.max(0.5, this.scale - amount);
    this.isZoomed = this.scale > 1;
    this.applyTransform();
  }

  resetZoom(): void {
    this.scale = 1;
    this.isZoomed = false;
    this.applyTransform();
  }

  rotateLeft(): void {
    this.rotation = (this.rotation - 90) % 360;
    this.applyTransform();
  }

  rotateRight(): void {
    this.rotation = (this.rotation + 90) % 360;
    this.applyTransform();
  }

  private applyTransform(): void {
    if (!this.imageElement?.nativeElement) return;
    
    const image = this.imageElement.nativeElement;
    image.style.transform = `scale(${this.scale}) rotate(${this.rotation}deg)`;
  }
} 