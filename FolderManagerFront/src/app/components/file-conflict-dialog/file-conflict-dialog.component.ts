import { Component, Inject, ViewEncapsulation, OnInit, ElementRef, NgZone, Renderer2, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { FileService } from '../../services/file.service';
import { firstValueFrom } from 'rxjs';
import { A11yModule } from '@angular/cdk/a11y';
import { ThemeService } from '../../services/theme.service';

export interface FileConflictDialogData {
  fileName: string;
  isMultipleFiles: boolean;
  folderId: number | null;
  existingFiles: string[]; // List of all existing file names in the current folder
}

export interface FileConflictDialogResult {
  action: 'replace' | 'rename' | 'skip' | 'cancel';
  newName?: string;
}

@Component({
  selector: 'app-file-conflict-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    A11yModule
  ],
  templateUrl: './file-conflict-dialog.component.html',
  styleUrls: ['./file-conflict-dialog.component.scss'],
  // Use ViewEncapsulation.None to ensure our CSS affects the dialog
  encapsulation: ViewEncapsulation.None
})
export class FileConflictDialogComponent implements OnInit, OnDestroy {
  newFileName: string = '';
  showRename = false;
  nameExists = false;
  
  // Track event listeners for cleanup
  private eventListeners: (() => void)[] = [];
  // Make isDarkMode public for template access
  public isDarkMode = false;

  constructor(
    public dialogRef: MatDialogRef<FileConflictDialogComponent, FileConflictDialogResult>,
    @Inject(MAT_DIALOG_DATA) public data: FileConflictDialogData,
    private fileService: FileService,
    private elementRef: ElementRef,
    private ngZone: NgZone,
    private renderer: Renderer2,
    private themeService: ThemeService
  ) {
    // Initialize newFileName with the original name
    this.newFileName = this.getInitialNewFileName();
    
    // Ensure dialog doesn't close on backdrop click
    this.dialogRef.disableClose = true;
    
    // Check if dark mode is enabled from the theme service
    this.isDarkMode = this.themeService.isDarkTheme();
    
    // Apply the correct class to the dialog
    this.dialogRef.addPanelClass('standalone-conflict-dialog');
    
    // Also apply a class if we're in dark mode
    if (this.isDarkMode) {
      this.dialogRef.addPanelClass('dark-theme-dialog');
    }
    
    // Apply specific panel class overrides for the modal
    setTimeout(() => {
      // Find the dialog container and add background styling
      const dialogContainer = document.querySelector('.cdk-overlay-pane:last-child .mat-dialog-container');
      if (dialogContainer && dialogContainer instanceof HTMLElement) {
        dialogContainer.style.backgroundColor = this.isDarkMode ? '#303134' : '#ffffff';
        dialogContainer.style.color = this.isDarkMode ? '#e8eaed' : '#3c4043';
      }
    }, 50);
  }
  
  ngOnInit(): void {
    // Add a class to the main element to help with styling
    this.elementRef.nativeElement.classList.add('file-conflict-dialog-component');
    
    // Wait for the dialog to be fully rendered in the DOM
    setTimeout(() => {
      this.attachDirectEventListeners();
      this.forceDialogThemeStyles();
    }, 100);
  }
  
  ngOnDestroy(): void {
    // Clean up event listeners when component is destroyed
    this.eventListeners.forEach(removeListener => removeListener());
  }
  
  /**
   * Attach direct DOM event listeners to buttons to bypass possible event blocking issues
   */
  private attachDirectEventListeners(): void {
    this.ngZone.runOutsideAngular(() => {
      const addButtonListener = (selector: string, eventHandler: (event: Event) => void) => {
        // First try to find button within our component
        let button = this.elementRef.nativeElement.querySelector(selector);
        
        // If not found, try to find it in the full DOM (for when the dialog is in a different location)
        if (!button) {
          button = document.querySelector(selector);
        }
        
        if (button) {
          // Create listener and add to cleanup list
          const clickListener = this.renderer.listen(button, 'click', (event: Event) => {
            event.stopPropagation();
            event.preventDefault();
            this.ngZone.run(() => eventHandler(event));
          });
          this.eventListeners.push(clickListener);
          
          // Make absolutely sure the button is clickable
          button.style.setProperty('pointer-events', 'auto', 'important');
          button.style.setProperty('cursor', 'pointer', 'important');
          button.style.setProperty('z-index', '100000', 'important');
          button.style.setProperty('position', 'relative', 'important');
        }
      };
      
      // Add listeners to all buttons (using their class names from the template)
      addButtonListener('.replace-button', () => this.onReplace());
      addButtonListener('.rename-toggle-button', () => {
        if (!this.showRename) {
          this.ngZone.run(() => {
            this.showRename = true;
            this.newFileName = this.getInitialNewFileName();
            this.checkNameExists();
            
            // Focus the input field after a short delay
            setTimeout(() => {
              const input = this.elementRef.nativeElement.querySelector('input') || 
                          document.querySelector('.standalone-conflict-dialog input') ||
                          document.querySelector('.dark-theme-dialog input') ||
                          document.querySelector('.rename-section input');
              
              if (input) {
                input.focus();
                input.select();
                
                // Apply styles directly to ensure they're applied
                if (this.isDarkMode) {
                  input.style.color = '#ffffff';
                  input.style.paddingLeft = '10px';
                  
                  // Try to find the parent field and apply styles
                  const parentField = input.closest('.mat-form-field');
                  if (parentField) {
                    const fieldFlex = parentField.querySelector('.mat-form-field-flex');
                    if (fieldFlex instanceof HTMLElement) {
                      // Keep the field background transparent
                      fieldFlex.style.backgroundColor = 'transparent';
                    }
                  }
                } else {
                  input.style.paddingLeft = '10px';
                }
              }
            }, 100);
          });
        }
      });
      addButtonListener('.save-button', () => this.onRename());
      addButtonListener('.cancel-button', () => this.toggleRename());
      addButtonListener('.skip-button', () => this.onSkip());
      addButtonListener('.cancel-button:last-child', () => this.onCancel());
      
      // Also attempt to fix the parent elements to ensure click propagation
      const fixElement = (selector: string) => {
        const element = document.querySelector(selector);
        if (element) {
          element.setAttribute('style', `
            pointer-events: auto !important;
            z-index: 100000 !important;
            position: relative !important;
          `);
        }
      };
      
      // Fix important container elements
      fixElement('.standalone-conflict-dialog');
      fixElement('.standalone-conflict-dialog .mat-dialog-container');
      fixElement('.standalone-conflict-dialog .mat-dialog-content');
      fixElement('.dialog-content');
      fixElement('.actions');
    });
  }

  onReplace(): void {
    this.dialogRef.close({ action: 'replace' });
  }

  async onRename(): Promise<void> {
    if (this.newFileName && !this.nameExists) {
      this.dialogRef.close({ action: 'rename', newName: this.newFileName });
    }
  }

  onSkip(): void {
    this.dialogRef.close({ action: 'skip' });
  }

  onCancel(): void {
    this.dialogRef.close({ action: 'cancel' });
  }

  toggleRename(): void {
    this.showRename = !this.showRename;
    if (this.showRename) {
      this.newFileName = this.getInitialNewFileName();
      this.checkNameExists();
      
      // Focus the input field after a short delay
      setTimeout(() => {
        const input = this.elementRef.nativeElement.querySelector('input') || 
                     document.querySelector('.standalone-conflict-dialog input');
        if (input) {
          input.focus();
          input.select();
          
          // Apply styles directly to the input element
          this.applyInputStyles(input);
        }
      }, 100);
    }
  }
  
  /**
   * Apply styles directly to the input element
   */
  private applyInputStyles(input: HTMLElement): void {
    if (this.isDarkMode) {
      input.style.color = '#ffffff';
      input.style.paddingLeft = '10px';
    } else {
      input.style.paddingLeft = '10px';
    }
  }

  /**
   * Generate a unique filename based on the original
   */
  public getInitialNewFileName(): string {
    // Get filename without extension
    const lastDotIndex = this.data.fileName.lastIndexOf('.');
    const extension = lastDotIndex !== -1 ? this.data.fileName.substring(lastDotIndex) : '';
    const baseName = lastDotIndex !== -1 ? this.data.fileName.substring(0, lastDotIndex) : this.data.fileName;
    
    // Add a suffix to create a unique name
    let counter = 1;
    let newName = `${baseName} (${counter})${extension}`;
    
    // Keep incrementing counter until we find a unique name
    while (this.data.existingFiles.includes(newName)) {
      counter++;
      newName = `${baseName} (${counter})${extension}`;
    }
    
    return newName;
  }

  async checkNameExists(): Promise<void> {
    if (!this.newFileName) {
      this.nameExists = false;
      return;
    }
    
    try {
      // First check if the name exists in our local list
      if (this.data.existingFiles.includes(this.newFileName)) {
        this.nameExists = true;
        return;
      }
      
      // Double-check with the server (in case the file was uploaded by someone else)
      const exists = await firstValueFrom(
        this.fileService.checkFileExists(this.newFileName, this.data.folderId)
      );
      this.nameExists = exists;
    } catch (error) {
      console.error('Error checking if file name exists:', error);
      this.nameExists = false; // Default to false if we can't check
    }
  }

  /**
   * Apply theme styles directly to the dialog container
   */
  private forceDialogThemeStyles(): void {
    // Try various selectors to find the dialog container
    const selectors = [
      '.mat-dialog-container',
      '.cdk-overlay-pane .mat-dialog-container',
      '.cdk-overlay-pane:last-child .mat-dialog-container',
      '.standalone-conflict-dialog .mat-dialog-container'
    ];
    
    for (const selector of selectors) {
      const dialogContainer = document.querySelector(selector);
      if (dialogContainer && dialogContainer instanceof HTMLElement) {
        // Apply background color based on theme
        if (this.isDarkMode) {
          dialogContainer.style.backgroundColor = '#303134';
          dialogContainer.style.color = '#e8eaed';
          
          // Also force parent background if found
          const parent = dialogContainer.parentElement;
          if (parent && parent instanceof HTMLElement) {
            parent.style.backgroundColor = '#303134';
          }
          
          // Find and style all input elements
          const inputs = dialogContainer.querySelectorAll('input');
          inputs.forEach(input => {
            if (input instanceof HTMLElement) {
              input.style.color = '#ffffff';
              input.style.paddingLeft = '10px';
            }
          });
        } else {
          dialogContainer.style.backgroundColor = '#ffffff';
        }
      }
    }
    
    // Also try to add style directly to container overlay
    const overlay = document.querySelector('.cdk-overlay-container');
    if (overlay) {
      const style = document.createElement('style');
      style.textContent = `
        .mat-dialog-container {
          background-color: ${this.isDarkMode ? '#303134' : '#ffffff'} !important;
          color: ${this.isDarkMode ? '#e8eaed' : '#3c4043'} !important;
        }
        
        .mat-dialog-container input.mat-input-element {
          color: ${this.isDarkMode ? '#ffffff' : '#3c4043'} !important;
          padding-left: 10px !important;
        }
      `;
      overlay.appendChild(style);
    }
  }
} 