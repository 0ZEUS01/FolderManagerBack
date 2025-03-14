import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  standalone: true
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  error: string | null = null;
  fieldErrors: { [key: string]: string } = {};
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
  }

  onSubmit(): void {
    if (this.registerForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.error = null;
      this.fieldErrors = {};
      
      const { username, email, password } = this.registerForm.value;
      
      this.authService.register(username, email, password).subscribe({
        next: (response) => {
          console.log('Registration successful:', response);
          this.router.navigate(['/login']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Registration error:', err);
          
          if (err.status === 400) {
            if (typeof err.error === 'object' && err.error !== null) {
              // Handle field-specific errors
              this.fieldErrors = err.error;
              if (err.error.error) {
                this.error = err.error.error;
              }
            } else {
              this.error = 'Invalid registration data. Please check your input.';
            }
          } else if (err.status === 409) {
            this.error = 'Username or email already exists.';
          } else {
            this.error = 'Registration failed. Please try again later.';
          }
          
          this.isSubmitting = false;
        }
      });
    }
  }
}
