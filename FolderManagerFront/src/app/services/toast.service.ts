import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toasts: {
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
    id: number;
  }[] = [];
  private nextId = 0;

  constructor() {}

  /**
   * Show a toast notification
   * @param message Message to display
   * @param type Type of toast (success, error, info, warning)
   * @param duration Duration in milliseconds (default: 3000)
   */
  show(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info', duration: number = 3000): void {
    const id = this.nextId++;
    const toast = { message, type, id };
    
    this.toasts.push(toast);
    
    // Remove the toast after the duration
    setTimeout(() => {
      this.remove(id);
    }, duration);
    
    // For now, just show in console
    const style = this.getConsoleStyle(type);
    console.log(`%c${type.toUpperCase()}: ${message}`, style);
  }

  /**
   * Show an error toast
   * @param message Message to display
   * @param duration Duration in milliseconds (default: 3000)
   */
  showError(message: string, duration: number = 3000): void {
    this.show(message, 'error', duration);
  }

  /**
   * Show a success toast
   * @param message Message to display
   * @param duration Duration in milliseconds (default: 3000)
   */
  showSuccess(message: string, duration: number = 3000): void {
    this.show(message, 'success', duration);
  }

  /**
   * Show an info toast
   * @param message Message to display
   * @param duration Duration in milliseconds (default: 3000)
   */
  showInfo(message: string, duration: number = 3000): void {
    this.show(message, 'info', duration);
  }

  /**
   * Show a warning toast
   * @param message Message to display
   * @param duration Duration in milliseconds (default: 3000)
   */
  showWarning(message: string, duration: number = 3000): void {
    this.show(message, 'warning', duration);
  }

  /**
   * Remove a toast by ID
   */
  private remove(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }

  /**
   * Get all active toasts
   */
  getToasts() {
    return this.toasts;
  }

  /**
   * Get console style for different toast types
   */
  private getConsoleStyle(type: 'success' | 'error' | 'info' | 'warning'): string {
    switch (type) {
      case 'success':
        return 'color: #2ecc71; font-weight: bold;';
      case 'error':
        return 'color: #e74c3c; font-weight: bold;';
      case 'warning':
        return 'color: #f39c12; font-weight: bold;';
      case 'info':
      default:
        return 'color: #3498db; font-weight: bold;';
    }
  }
} 