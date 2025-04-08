import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'app_theme';
  private currentThemeSubject = new BehaviorSubject<string>(this.getStoredTheme());
  
  constructor() {
    // Apply theme on service initialization
    this.applyTheme(this.currentThemeSubject.value);
  }

  private getStoredTheme(): string {
    const storedTheme = localStorage.getItem(this.THEME_KEY);
    // Default to dark theme if not set
    return storedTheme || 'dark';
  }

  public getCurrentTheme(): Observable<string> {
    return this.currentThemeSubject.asObservable();
  }

  public isDarkTheme(): boolean {
    return this.currentThemeSubject.value === 'dark';
  }

  public toggleTheme(): void {
    const newTheme = this.currentThemeSubject.value === 'light' ? 'dark' : 'light';
    this.setTheme(newTheme);
  }

  public setTheme(theme: string): void {
    localStorage.setItem(this.THEME_KEY, theme);
    this.currentThemeSubject.next(theme);
    this.applyTheme(theme);
  }

  private applyTheme(theme: string): void {
    document.body.classList.remove('light-theme', 'dark-theme');
    document.body.classList.add(`${theme}-theme`);
  }
} 