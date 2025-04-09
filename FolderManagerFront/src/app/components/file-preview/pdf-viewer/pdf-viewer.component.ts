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
  isDarkTheme: boolean = true;
  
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
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    }
  }
  
  ngOnInit(): void {
    this.scale = this.initialZoom;
    
    if (!this.authenticatedPdfUrl) {
      this.pdfLoadError = true;
      this.errorMessage = 'PDF URL is not provided.';
      this.error.emit();
      return;
    }
    
    // Initialize PDF.js worker
    if (!pdfjsLib) {
      this.pdfLoadError = true;
      this.errorMessage = 'PDF viewer library not loaded.';
      this.error.emit();
      return;
    }
    
    // Configure PDF.js to be more lenient with malformed PDFs
    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    }
    
    // Load the PDF using authenticated HTTP request
    this.loadPdf();
  }
  
  ngAfterViewInit(): void {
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
    
    // Use HTTP client to get the PDF with credentials
    this.http.get(this.authenticatedPdfUrl, {
      responseType: 'arraybuffer',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (data: ArrayBuffer) => {
        // Convert the array buffer to a Uint8Array
        const uint8Array = new Uint8Array(data);
        this.pdfData = uint8Array;
        
        // Make sure worker is set before loading the PDF
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
        }
        
        // Load the PDF using PDF.js
        pdfjsLib.getDocument({ data: uint8Array }).promise
          .then((pdf: any) => {
            this.pdfDoc = pdf;
            this.totalPages = pdf.numPages;
            this.isLoading = false;
            
            // Only render all pages if the view is already initialized
            if (this.viewInitialized) {
              setTimeout(() => {
                this.renderAllPages();
              }, 0);
            }
          })
          .catch((error: any) => {
            this.pdfLoadError = true;
            this.isLoading = false;
            this.error.emit();
          });
      },
      error: (err) => {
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
          this.currentPage = i + 1;
          break;
        }
      }
    }
  }
  
  /**
   * Scroll to a specific page
   */
  scrollToPage(pageNum: number): void {
    if (!this.pdfContainer || pageNum < 1 || pageNum > this.totalPages) {
      return;
    }
    
    // Validate page positions exist
    if (this.pagePositions.length < pageNum) {
      // If page positions aren't calculated yet, wait a bit and try again
      setTimeout(() => this.scrollToPage(pageNum), 100);
      return;
    }
    
    // Get position of the requested page
    const pagePosition = this.pagePositions[pageNum - 1];
    if (!pagePosition) return;
    
    // Set scrolling flag to prevent scroll event handling
    this.scrolling = true;
    
    // Scroll to the page
    this.pdfContainer.nativeElement.scrollTop = pagePosition.top;
    
    // Update current page
    this.currentPage = pageNum;
    
    // Reset scrolling flag after a short delay
    setTimeout(() => {
      this.scrolling = false;
    }, 100);
  }
  
  /**
   * Go to the page specified in the input
   */
  goToPage(event: Event): void {
    event.preventDefault();
    const pageNum = parseInt(this.currentPage.toString(), 10);
    
    if (isNaN(pageNum) || pageNum < 1 || pageNum > this.totalPages) {
      // Invalid page number, reset to current
      this.currentPage = this.getCurrentPageFromScroll();
      return;
    }
    
    this.scrollToPage(pageNum);
  }
  
  /**
   * Render all pages of the PDF
   */
  private async renderAllPages(): Promise<void> {
    if (!this.pdfDoc || !this.pdfContainer || !this.viewInitialized) {
      return;
    }
    
    // Clear previous canvases
    this.pdfContainer.nativeElement.innerHTML = '';
    this.canvases = [];
    this.pagePositions = [];
    
    // Create a div for each page
    for (let i = 1; i <= this.totalPages; i++) {
      const pageDiv = document.createElement('div');
      pageDiv.className = 'pdf-page';
      pageDiv.id = `page-${i}`;
      
      const canvas = document.createElement('canvas');
      canvas.className = 'pdf-canvas';
      pageDiv.appendChild(canvas);
      
      this.pdfContainer.nativeElement.appendChild(pageDiv);
      this.canvases.push(canvas);
      
      try {
        // Get the page
        const page = await this.pdfDoc.getPage(i);
        
        // Calculate scale based on the PDF's original size
        const viewport = page.getViewport({ scale: this.scale });
        
        // Set canvas dimensions
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        // Create a div to measure the rendered page position
        const rect = canvas.getBoundingClientRect();
        const containerRect = this.pdfContainer.nativeElement.getBoundingClientRect();
        const scrollTop = this.pdfContainer.nativeElement.scrollTop;
        
        // Store page position relative to the container
        this.pagePositions.push({
          top: rect.top - containerRect.top + scrollTop,
          bottom: rect.bottom - containerRect.top + scrollTop
        });
        
        // Render the PDF page to the canvas with white background
        const renderContext = {
          canvasContext: canvas.getContext('2d'),
          viewport: viewport,
          background: 'rgb(255, 255, 255)'
        };
        
        await page.render(renderContext).promise;
      } catch (error) {
        // Handle error for this specific page
        const errorDiv = document.createElement('div');
        errorDiv.className = 'pdf-page-error';
        errorDiv.textContent = `Error rendering page ${i}. The page might be corrupted.`;
        pageDiv.innerHTML = '';
        pageDiv.appendChild(errorDiv);
      }
    }
    
    // Update current page based on scroll position
    this.currentPage = this.getCurrentPageFromScroll();
  }
  
  /**
   * Get the current page based on scroll position
   */
  private getCurrentPageFromScroll(): number {
    if (!this.pdfContainer || this.pagePositions.length === 0) {
      return 1;
    }
    
    const container = this.pdfContainer.nativeElement;
    const scrollTop = container.scrollTop;
    const viewportHeight = container.clientHeight;
    const viewportMid = scrollTop + (viewportHeight / 2);
    
    // Find which page contains the middle of the viewport
    for (let i = 0; i < this.pagePositions.length; i++) {
      const { top, bottom } = this.pagePositions[i];
      if (viewportMid >= top && viewportMid <= bottom) {
        return i + 1;
      }
    }
    
    // Default to first page if no match found
    return 1;
  }

  toggleTheme(): void {
    this.isDarkTheme = !this.isDarkTheme;
    // Re-render pages to apply theme
    if (this.pdfDoc) {
      this.renderAllPages();
    }
  }
}