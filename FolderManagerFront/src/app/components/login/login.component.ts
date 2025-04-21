import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    TranslateModule, 
    LanguageSelectorComponent,
    ThemeToggleComponent
  ],
  standalone: true
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  error: string | null = null;
  isSubmitting = false;
  showDisabledModal = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  onSubmit(): void {
    if (this.loginForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.error = null;
      this.showDisabledModal = false;
      
      const { username: usernameOrEmail, password } = this.loginForm.value;
      
      this.authService.login(usernameOrEmail, password)
        .pipe(
          finalize(() => {
            this.isSubmitting = false;
          })
        )
        .subscribe({
          next: (response) => {
            if (response && response.id) {
              // Check if user is disabled
              if (response.isDisabled) {
                this.showDisabledModal = true;
                this.error = 'LOGIN.ACCOUNT_DISABLED';
                this.authService.logout(); // Logout if user is disabled
              } else {
                this.error = null;
                this.router.navigate(['/dashboard']);
              }
            } else {
              this.error = 'LOGIN.LOGIN_FAILED';
            }
          },
          error: (err: HttpErrorResponse) => {
            if (err.status === 401) {
              if (err.error?.message?.includes('disabled')) {
                this.showDisabledModal = true;
                this.error = 'LOGIN.ACCOUNT_DISABLED';
              } else {
                this.error = 'LOGIN.INVALID_CREDENTIALS';
              }
            } else if (err.status === 400) {
              this.error = err.error?.message || 'LOGIN.LOGIN_FAILED';
            } else {
              this.error = 'LOGIN.LOGIN_FAILED';
            }
          }
        });
    }
  }

  closeDisabledModal(): void {
    this.showDisabledModal = false;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}
