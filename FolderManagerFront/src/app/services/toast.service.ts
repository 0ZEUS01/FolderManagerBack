import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  constructor() {}

  showSuccess(message: string): void {
    // For now, we'll use window.alert as a simple implementation
    // In a real application, you would use a proper toast component
    alert(`Success: ${message}`);
  }

  showError(message: string): void {
    // For now, we'll use window.alert as a simple implementation
    // In a real application, you would use a proper toast component
    alert(`Error: ${message}`);
  }
} 