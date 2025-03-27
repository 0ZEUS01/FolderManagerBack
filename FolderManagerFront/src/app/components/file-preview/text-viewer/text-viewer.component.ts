import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-text-viewer',
  templateUrl: './text-viewer.component.html',
  styleUrls: ['./text-viewer.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class TextViewerComponent implements OnInit {
  @Input() authenticatedTextUrl: string = '';
  @Output() error = new EventEmitter<void>();
  
  isLoading: boolean = true;
  loadError: boolean = false;
  textContent: string = '';
  isFullscreen: boolean = false;
  fontSize: number = 14;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadTextContent();
  }

  private loadTextContent() {
    this.isLoading = true;
    this.loadError = false;

    this.http.get(this.authenticatedTextUrl, {
      responseType: 'text',
      withCredentials: true
    }).subscribe({
      next: (content: string) => {
        this.textContent = content;
        this.isLoading = false;
        this.loadError = false;
      },
      error: (error) => {
        console.error('Error loading text:', error);
        this.loadError = true;
        this.isLoading = false;
        this.error.emit();
      }
    });
  }

  increaseFontSize() {
    this.fontSize = Math.min(this.fontSize + 2, 24);
  }

  decreaseFontSize() {
    this.fontSize = Math.max(this.fontSize - 2, 8);
  }

  resetFontSize() {
    this.fontSize = 14;
  }

  toggleFullscreen() {
    this.isFullscreen = !this.isFullscreen;
  }
} 