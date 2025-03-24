import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  private currentLang = new BehaviorSubject<string>('en');
  
  constructor(private translate: TranslateService) {
    // Initialize with browser language or saved preference
    const savedLang = localStorage.getItem('preferredLanguage');
    const initialLang = savedLang || 'en';
    this.setLanguage(initialLang);
  }

  public setLanguage(lang: string): void {
    // Save to localStorage for persistence
    localStorage.setItem('preferredLanguage', lang);
    this.translate.use(lang);
    this.currentLang.next(lang);
  }

  public getCurrentLang(): Observable<string> {
    return this.currentLang.asObservable();
  }

  public getAvailableLanguages(): {code: string, name: string}[] {
    return [
      { code: 'en', name: 'English' },
      { code: 'fr', name: 'Français' }
    ];
  }
} 