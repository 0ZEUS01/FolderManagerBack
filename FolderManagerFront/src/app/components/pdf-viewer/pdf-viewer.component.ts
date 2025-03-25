import { Component, OnInit, Input, ElementRef, ViewChild, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ToastService } from '../../services/toast.service';
import * as pdfjsLib from 'pdfjs-dist';

@Component({
  selector: 'app-pdf-viewer',
  templateUrl: './pdf-viewer.component.html',
  styleUrls: ['./pdf-viewer.component.scss'],
  standalone: true,
  imports: [CommonModule, DecimalPipe]
})
export class PdfViewerComponent implements OnInit, OnDestroy, OnChanges {
  @Input() fileUrl: string = '';
  @Input() fileName: string = '';
  @Input() directFilePath: string = '';
  @Input() withCredentials: boolean = true;
  
  @ViewChild('pdfCanvas') pdfCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pdfContainer') pdfContainer!: ElementRef<HTMLDivElement>;

  public pdfDoc: any = null;
  public pageNum: number = 1;
  public pageCount: number = 0;
  public pageRendering: boolean = false;
  public pageNumPending: number | null = null;
  public scale: number = 1.0;
  public loading: boolean = true;
  public error: boolean = false;
  
  private ctx: CanvasRenderingContext2D | null = null;

  constructor(
    private http: HttpClient,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    // Set the workerSrc property to the URL where pdf.worker.js is located
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    this.loadPdf();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['fileUrl'] && !changes['fileUrl'].firstChange) || 
        (changes['directFilePath'] && !changes['directFilePath'].firstChange)) {
      this.loadPdf();
    }
  }

  ngOnDestroy(): void {
    if (this.pdfDoc) {
      this.pdfDoc.destroy();
    }
  }

  loadPdf(): void {
    this.loading = true;
    this.error = false;
    this.pageNum = 1;
    
    // First try to load from direct file path if provided
    if (this.directFilePath) {
      try {
        // Create a URL to the file on the local file system
        const directUrl = `file://${this.directFilePath}`;
        console.log('Loading PDF from direct path:', directUrl);
        this.loadPdfFromUrl(directUrl);
        return;
      } catch (error) {
        console.error('Error loading PDF from direct path:', error);
        // Fall back to fileUrl
      }
    }
    
    // If direct path fails or is not available, use the API URL
    if (!this.fileUrl) {
      this.error = true;
      this.loading = false;
      return;
    }
    
    // If we already have a PDF document, clean it up
    if (this.pdfDoc) {
      this.pdfDoc.destroy();
      this.pdfDoc = null;
    }

    // For local or blob URLs
    if (this.fileUrl.startsWith('blob:') || this.fileUrl.startsWith('data:')) {
      this.loadPdfFromUrl(this.fileUrl);
      return;
    }

    // For URLs requiring authentication, fetch the PDF as a blob first
    this.http.get(this.fileUrl, {
      responseType: 'blob',
      withCredentials: this.withCredentials
    }).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        this.loadPdfFromUrl(url);
      },
      error: (err) => {
        console.error('Error loading PDF:', err);
        this.error = true;
        this.loading = false;
        this.toastService.showError('Failed to load PDF. Please try again later.');
      }
    });
  }

  private loadPdfFromUrl(url: string): void {
    const loadingTask = pdfjsLib.getDocument(url);
    
    loadingTask.promise.then((pdfDoc: any) => {
      this.pdfDoc = pdfDoc;
      this.pageCount = pdfDoc.numPages;
      this.loading = false;
      
      // Initial render of the PDF
      this.renderPage(this.pageNum);
    }, (reason: any) => {
      console.error('Error during PDF loading:', reason);
      this.error = true;
      this.loading = false;
      this.toastService.showError('Failed to load PDF. The file might be corrupted or in an unsupported format.');
    });
  }

  renderPage(num: number): void {
    if (!this.pdfDoc) return;
    
    this.pageRendering = true;
    
    // Using promise to fetch the page
    this.pdfDoc.getPage(num).then((page: any) => {
      if (!this.pdfCanvas) return;
      
      const canvas = this.pdfCanvas.nativeElement;
      this.ctx = canvas.getContext('2d');
      
      if (!this.ctx) return;
      
      const viewport = page.getViewport({ scale: this.scale });
      
      // Set canvas dimensions to match the viewport
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      // Render PDF page into canvas context
      const renderContext = {
        canvasContext: this.ctx,
        viewport: viewport
      };
      
      const renderTask = page.render(renderContext);
      
      // Wait for rendering to finish
      renderTask.promise.then(() => {
        this.pageRendering = false;
        
        if (this.pageNumPending !== null) {
          // New page rendering is pending
          this.renderPage(this.pageNumPending);
          this.pageNumPending = null;
        }
      });
    }).catch((error: any) => {
      console.error('Error rendering page:', error);
      this.pageRendering = false;
      this.toastService.showError('Error rendering PDF page');
    });
  }

  queueRenderPage(num: number): void {
    if (this.pageRendering) {
      this.pageNumPending = num;
    } else {
      this.renderPage(num);
    }
  }

  prevPage(): void {
    if (this.pageNum <= 1) return;
    this.pageNum--;
    this.queueRenderPage(this.pageNum);
  }

  nextPage(): void {
    if (this.pageNum >= this.pageCount) return;
    this.pageNum++;
    this.queueRenderPage(this.pageNum);
  }

  zoomIn(): void {
    this.scale += 0.25;
    this.queueRenderPage(this.pageNum);
  }

  zoomOut(): void {
    if (this.scale <= 0.5) return;
    this.scale -= 0.25;
    this.queueRenderPage(this.pageNum);
  }

  resetZoom(): void {
    this.scale = 1.0;
    this.queueRenderPage(this.pageNum);
  }

  reloadPdf(): void {
    this.loadPdf();
  }
} 