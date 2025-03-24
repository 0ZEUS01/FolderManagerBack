import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <div class="language-dropdown">
      <button class="language-btn" (click)="toggleDropdown()">
        <i class="fas fa-globe"></i>
        <span>{{ currentLang | uppercase }}</span>
      </button>
      <div class="language-options" *ngIf="showDropdown">
        <div 
          *ngFor="let lang of languages" 
          class="language-option" 
          [class.active]="lang.code === currentLang"
          (click)="selectLanguage(lang.code)">
          {{ lang.name }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .language-dropdown {
      position: relative;
      margin-right: 15px;
    }
    
    .language-btn {
      background: none;
      border: none;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      cursor: pointer;
      color: #2c3e50;
      border-radius: 4px;
      transition: background-color 0.2s ease;
    }
    
    .language-btn:hover {
      background-color: rgba(0, 0, 0, 0.05);
    }
    
    .language-options {
      position: absolute;
      top: 100%;
      right: 0;
      background-color: white;
      border-radius: 4px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
      overflow: hidden;
      z-index: 1000;
      min-width: 150px;
      margin-top: 5px;
    }
    
    .language-option {
      padding: 10px 15px;
      cursor: pointer;
      transition: background-color 0.2s ease;
    }
    
    .language-option:hover {
      background-color: #f8f9fa;
    }
    
    .language-option.active {
      background-color: #e9ecef;
      font-weight: 500;
    }
  `]
})
export class LanguageSelectorComponent implements OnInit {
  currentLang = 'en';
  languages: {code: string, name: string}[] = [];
  showDropdown = false;

  constructor(private languageService: LanguageService) { }

  ngOnInit(): void {
    this.languageService.getCurrentLang().subscribe(lang => {
      this.currentLang = lang;
    });
    
    this.languages = this.languageService.getAvailableLanguages();
  }

  toggleDropdown(): void {
    this.showDropdown = !this.showDropdown;
  }

  selectLanguage(langCode: string): void {
    this.languageService.setLanguage(langCode);
    this.showDropdown = false;
  }
} 