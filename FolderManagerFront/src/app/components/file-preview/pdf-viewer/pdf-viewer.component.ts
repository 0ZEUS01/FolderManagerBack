import { Component, OnInit, Input, Output, EventEmitter, OnDestroy, ElementRef, ViewChild, AfterViewInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SafeResourceUrl, SafeUrl, DomSanitizer } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

// Import PDF.js
import * as pdfjsLib from 'pdfjs-dist';

// Set the worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './pdf-viewer.component.html',
  styleUrls: ['./pdf-viewer.component.scss']
})
export class PdfViewerComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() authenticatedPdfUrl: string = '';
  @Input() fileName: string = '';
  @Input() directFilePath: string = '';
  @Input() withCredentials: boolean = true;
  @Input() initialZoom: number = 1.0;
  
  @Output() error = new EventEmitter<void>();
  
  @ViewChild('pdfContainer') pdfContainer!: ElementRef<HTMLDivElement>;
  
  pdfDoc: any = null;
  scale: number = 1.0;
  totalPages: number = 0;
  currentPage: number = 1;
  isLoading: boolean = true;
  pdfLoadError: boolean = false;
  errorMessage: string = 'Failed to load preview. The file might be corrupted or in an unsupported format.';
  loadAttempts: number = 0;
  maxLoadAttempts: number = 2;
  pdfData: Uint8Array | null = null;
  
  private canvases: HTMLCanvasElement[] = [];
  private viewInitialized = false;
  private pagePositions: { top: number, bottom: number }[] = [];
  private scrolling: boolean = false;
  
  constructor(
    private sanitizer: DomSanitizer,
    private http: HttpClient
  ) {
    // Double check that the worker source is set
    if (pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
      console.log('Setting PDF.js worker source in constructor');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    }
  }
  
  ngOnInit(): void {
    this.scale = this.initialZoom;
    
    if (!this.authenticatedPdfUrl) {
      console.error('PDF URL is not provided');
      this.pdfLoadError = true;
      this.errorMessage = 'PDF URL is not provided.';
      this.error.emit();
      return;
    }
    
    // Initialize PDF.js worker
    if (!pdfjsLib) {
      console.error('PDF.js library not loaded');
      this.pdfLoadError = true;
      this.errorMessage = 'PDF viewer library not loaded.';
      this.error.emit();
      return;
    }
    
    // Configure PDF.js to be more lenient with malformed PDFs
    if (pdfjsLib.GlobalWorkerOptions) {
      console.log('Setting PDF.js worker source in ngOnInit');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    }
    
    // Load the PDF using authenticated HTTP request
    this.loadPdf();
  }
  
  ngAfterViewInit(): void {
    console.log('View initialized, pdfContainer available:', !!this.pdfContainer);
    this.viewInitialized = true;
    // If PDF data was already loaded before view was initialized, render it now
    if (this.pdfData && this.pdfDoc) {
      setTimeout(() => {
        this.renderAllPages();
      }, 0);
    }
  }
  
  ngOnDestroy(): void {
    // Clean up any resources if needed
    if (this.pdfDoc) {
      this.pdfDoc.destroy();
    }
  }
  
  loadPdf(): void {
    this.isLoading = true;
    this.pdfLoadError = false;
    this.loadAttempts++;
    
    console.log('Loading PDF from URL:', this.authenticatedPdfUrl);
    
    // Use HTTP client to get the PDF with credentials
    this.http.get(this.authenticatedPdfUrl, {
      responseType: 'arraybuffer',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (data: ArrayBuffer) => {
        // Convert the array buffer to a Uint8Array
        const uint8Array = new Uint8Array(data);
        this.pdfData = uint8Array;
        
        console.log('PDF data loaded, length:', uint8Array.length);
        
        // Make sure worker is set before loading the PDF
        if (pdfjsLib.GlobalWorkerOptions) {
          console.log('Setting PDF.js worker source before loading PDF');
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
        }
        
        // Load the PDF using PDF.js
        pdfjsLib.getDocument({ data: uint8Array }).promise
          .then((pdf: any) => {
            console.log('PDF document loaded successfully, pages:', pdf.numPages);
            this.pdfDoc = pdf;
            this.totalPages = pdf.numPages;
            this.isLoading = false;
            
            // Only render all pages if the view is already initialized
            if (this.viewInitialized) {
              console.log('View is initialized, rendering all pages');
              setTimeout(() => {
                this.renderAllPages();
              }, 0);
            } else {
              console.log('View not yet initialized, will render when ready');
            }
          })
          .catch((error: any) => {
            console.error('Error loading PDF document:', error);
            this.pdfLoadError = true;
            this.isLoading = false;
            this.error.emit();
          });
      },
      error: (err) => {
        console.error('HTTP error loading PDF:', err);
        this.pdfLoadError = true;
        this.isLoading = false;
        this.errorMessage = 'Failed to load PDF file. The server returned an error.';
        this.error.emit();
      }
    });
  }

  zoomIn(): void {
    this.scale += 0.25;
    this.renderAllPages(); // Re-render all pages with new scale
  }

  zoomOut(): void {
    if (this.scale <= 0.5) return;
    this.scale -= 0.25;
    this.renderAllPages(); // Re-render all pages with new scale
  }

  downloadPdf(): void {
    // Create a link and trigger download
    const link = document.createElement('a');
    link.href = this.authenticatedPdfUrl;
    link.download = this.fileName || 'document.pdf';
    link.target = '_blank';
    link.click();
  }
  
  /**
   * Handle scroll events to update current page
   */
  onScroll(event: Event): void {
    if (this.scrolling) return;
    
    // Determine which page is most visible in the viewport
    if (this.pagePositions.length > 0 && this.pdfContainer) {
      const container = this.pdfContainer.nativeElement;
      const scrollTop = container.scrollTop;
      const viewportHeight = container.clientHeight;
      const viewportMid = scrollTop + (viewportHeight / 2);
      
      // Find which page contains the middle of the viewport
      for (let i = 0; i < this.pagePositions.length; i++) {
        const { top, bottom } = this.pagePositions[i];
        if (viewportMid >= top && viewportMid <= bottom) {
          if (this.currentPage !== i + 1) {
            this.currentPage = i + 1;
          }
          break;
        }
      }
    }
  }
  
  /**
   * Scroll to a specific page
   */
  scrollToPage(pageNum: number): void {
    if (pageNum < 1 || pageNum > this.totalPages || !this.pdfContainer) return;
    
    // Remember the current page
    this.currentPage = pageNum;
    
    // If we have position data, scroll to it
    if (this.pagePositions.length >= pageNum) {
      this.scrolling = true;
      const container = this.pdfContainer.nativeElement;
      const position = this.pagePositions[pageNum - 1];
      
      // Scroll to the page
      container.scrollTo({
        top: position.top,
        behavior: 'smooth'
      });
      
      // Reset scrolling flag after animation completes
      setTimeout(() => {
        this.scrolling = false;
      }, 500);
    }
  }
  
  /**
   * Go to a specific page via input
   */
  goToPage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const pageNum = parseInt(input.value);
    
    if (pageNum > 0 && pageNum <= this.totalPages) {
      this.scrollToPage(pageNum);
    } else {
      // Reset to current page if invalid input
      input.value = this.currentPage.toString();
    }
  }
  
  /**
   * Renders all pages of the PDF
   */
  private async renderAllPages(): Promise<void> {
    if (!this.viewInitialized || !this.pdfContainer || !this.pdfDoc) {
      console.error('Cannot render PDF: View not initialized or PDF not loaded');
      return;
    }
    
    // Clear previous renders
    const container = this.pdfContainer.nativeElement;
    container.innerHTML = '';
    this.canvases = [];
    this.pagePositions = [];
    
    console.log(`Rendering all ${this.totalPages} pages of PDF`);
    
    // Loop through each page and render it
    for (let pageNum = 1; pageNum <= this.totalPages; pageNum++) {
      try {
        // Create a canvas for this page
        const canvas = document.createElement('canvas');
        this.canvases.push(canvas);
        container.appendChild(canvas);
        
        // Get the page
        const page = await this.pdfDoc.getPage(pageNum);
        
        // Determine canvas dimensions
        const viewport = page.getViewport({ scale: this.scale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        // Prepare canvas for rendering
        const context = canvas.getContext('2d');
        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };
        
        // Render the page
        await page.render(renderContext).promise;
        console.log(`Page ${pageNum} rendered successfully`);
        
        // Store the position information for this page
        const rect = canvas.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        this.pagePositions.push({
          top: canvas.offsetTop,
          bottom: canvas.offsetTop + canvas.offsetHeight
        });
      } catch (error) {
        console.error(`Error rendering page ${pageNum}:`, error);
      }
    }
    
    // Initial update of current page
    setTimeout(() => {
      this.onScroll({} as Event);
    }, 100);
  }
}