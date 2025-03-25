import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-text-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './text-viewer.component.html',
  styleUrls: ['./text-viewer.component.scss']
})
export class TextViewerComponent implements OnInit {
  @Input() fileUrl: string = '';
  @Input() directFilePath: string = '';
  @Input() fileId: number = 0;
  @Input() fileName: string = '';

  @Output() error = new EventEmitter<void>();

  textContent: string = '';
  isLoading: boolean = true;
  hasError: boolean = false;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadTextFile();
  }

  loadTextFile(): void {
    this.isLoading = true;
    this.hasError = false;

    // First try the direct file path if available
    if (this.directFilePath) {
      this.loadFromDirectPath();
    } else if (this.fileUrl) {
      this.loadFromUrl();
    } else {
      this.handleError('No file path or URL provided');
    }
  }

  private loadFromDirectPath(): void {
    // For security reasons, browser can't directly access local file system
    // We'll still need to use an HTTP request to a URL that serves the file
    this.loadFromUrl();
  }

  private loadFromUrl(): void {
    this.http.get(this.fileUrl, { responseType: 'text' }).subscribe({
      next: (content) => {
        this.textContent = content;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading text file:', err);
        this.handleError('Failed to load text file');
      }
    });
  }

  private handleError(message: string): void {
    console.error(message);
    this.hasError = true;
    this.isLoading = false;
    this.error.emit();
  }
} 