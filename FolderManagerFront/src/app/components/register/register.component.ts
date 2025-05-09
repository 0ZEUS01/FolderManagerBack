import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslateModule } from '@ngx-translate/core';
import { ClickOutsideDirective } from '../../directives/click-outside.directive';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    TranslateModule, 
    ClickOutsideDirective,
    LanguageSelectorComponent,
    ThemeToggleComponent
  ],
  standalone: true
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  error: string | null = null;
  fieldErrors: { [key: string]: string } = {};
  isSubmitting = false;
  username: string = '';
  showUserMenu = false;
  isAdmin: boolean = false;
  
  // Password visibility
  showPassword = false;
  showConfirmPassword = false;
  
  // Modal state
  showModal = false;
  modalMessage = '';
  isSuccessModal = true;
  modalTimeout: any = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    public router: Router
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      poste: [''],
      isAdmin: [false],
      isDisabled: [false]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  ngOnInit(): void {
    // Only redirect non-admin users
    if (this.authService.isAuthenticated() && !this.authService.getCurrentUser()?.isAdmin) {
      this.router.navigate(['/dashboard']);
    }
    this.loadUsername();
  }

  loadUsername(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.username = user.username;
      this.isAdmin = user.isAdmin || false;
    } else {
      this.username = 'User';
      this.isAdmin = false;
    }
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  closeUserMenu(): void {
    this.showUserMenu = false;
  }

  logout(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
  
  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  showSuccessModal(message: string): void {
    this.modalMessage = message;
    this.isSuccessModal = true;
    this.showModal = true;
    
    // Auto-hide after 3 seconds
    this.modalTimeout = setTimeout(() => {
      this.closeModal();
    }, 3000);
  }

  showErrorModal(message: string): void {
    this.modalMessage = message;
    this.isSuccessModal = false;
    this.showModal = true;
    
    // Auto-hide after 3 seconds
    this.modalTimeout = setTimeout(() => {
      this.closeModal();
    }, 3000);
  }

  closeModal(): void {
    this.showModal = false;
    if (this.modalTimeout) {
      clearTimeout(this.modalTimeout);
      this.modalTimeout = null;
    }
  }

  onSubmit(): void {
    if (this.registerForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.error = null;
      this.fieldErrors = {};
      
      const { username, firstName, lastName, email, password, poste, isAdmin, isDisabled } = this.registerForm.value;
      
      this.authService.register(username, email, password, firstName, lastName, poste, isAdmin, isDisabled).subscribe({
        next: (response) => {
          this.showSuccessModal('REGISTER.SUCCESS_MESSAGE');
          // Reset form after successful registration
          this.registerForm.reset({
            username: '',
            firstName: '',
            lastName: '',
            email: '',
            password: '',
            confirmPassword: '',
            poste: '',
            isAdmin: false,
            isDisabled: false
          });
          this.isSubmitting = false;
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 400) {
            if (typeof err.error === 'object' && err.error !== null) {
              // Handle field-specific errors
              this.fieldErrors = err.error;
              if (err.error.error) {
                this.error = err.error.error;
                this.showErrorModal(err.error.error);
              } else {
                this.showErrorModal('REGISTER.INVALID_DATA');
              }
            } else {
              this.error = 'Invalid registration data. Please check your input.';
              this.showErrorModal('REGISTER.INVALID_DATA');
            }
          } else if (err.status === 409) {
            this.error = 'Username or email already exists.';
            this.showErrorModal('REGISTER.USER_EXISTS');
          } else {
            this.error = 'Registration failed. Please try again later.';
            this.showErrorModal('REGISTER.REGISTRATION_FAILED');
          }
          
          this.isSubmitting = false;
        }
      });
    }
  }
}
