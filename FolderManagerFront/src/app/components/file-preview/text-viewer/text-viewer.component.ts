import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
declare var Prism: any;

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
  highlightedContent: SafeHtml = '';
  isFullscreen: boolean = false;
  fontSize: number = 14;
  isDarkTheme: boolean = true;

  constructor(
    private http: HttpClient,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.loadTextContent();
    this.loadPrismIfNeeded();
  }

  private loadPrismIfNeeded() {
    if (!(window as any).Prism) {
      // Load Prism.js dynamically
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.24.1/prism.min.js';
      script.onload = () => {
        // Load additional languages
        this.loadPrismLanguage('sql');
        this.loadPrismLanguage('typescript');
        this.loadPrismLanguage('javascript');
        this.loadPrismLanguage('css');
        this.loadPrismLanguage('markup');
        this.loadPrismLanguage('json');
      };
      document.head.appendChild(script);

      // Load Prism CSS
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.24.1/themes/prism-tomorrow.min.css';
      document.head.appendChild(link);
    }
  }

  private loadPrismLanguage(language: string) {
    const script = document.createElement('script');
    script.src = `https://cdnjs.cloudflare.com/ajax/libs/prism/1.24.1/components/prism-${language}.min.js`;
    document.head.appendChild(script);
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
        this.highlightCode();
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

  private highlightCode() {
    if (!(window as any).Prism) {
      setTimeout(() => this.highlightCode(), 100);
      return;
    }

    // Detect language from file extension or content
    let language = this.detectLanguage();
    
    // Highlight the code
    let highlighted = Prism.highlight(
      this.textContent,
      Prism.languages[language] || Prism.languages.plain,
      language
    );

    // Make it safe for insertion
    this.highlightedContent = this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

  private detectLanguage(): string {
    // Get file extension from URL
    const urlParts = this.authenticatedTextUrl.split('.');
    const extension = urlParts[urlParts.length - 1].toLowerCase();

    // Map extensions to Prism language names
    const languageMap: { [key: string]: string } = {
      'ts': 'typescript',
      'js': 'javascript',
      'jsx': 'javascript',
      'tsx': 'typescript',
      'css': 'css',
      'scss': 'scss',
      'html': 'markup',
      'xml': 'markup',
      'json': 'json',
      'sql': 'sql',
      'txt': 'plain'
    };

    return languageMap[extension] || 'plain';
  }

  toggleTheme() {
    this.isDarkTheme = !this.isDarkTheme;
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