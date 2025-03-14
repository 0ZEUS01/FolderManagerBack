import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  standalone: true
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  error: string | null = null;
  isSubmitting = false;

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
      
      const { username, password } = this.loginForm.value;
      
      this.authService.login(username, password)
        .pipe(
          finalize(() => {
            this.isSubmitting = false;
          })
        )
        .subscribe({
          next: (response) => {
            console.log('Login successful:', response);
            if (response && response.id) {
              this.error = null;
            } else {
              this.error = 'Invalid response from server';
            }
          },
          error: (err: HttpErrorResponse) => {
            console.error('Login error:', err);
            
            if (err.status === 401) {
              this.error = 'Invalid username or password';
            } else if (err.status === 400) {
              this.error = err.error?.message || 'Invalid login data';
            } else {
              this.error = 'Login failed. Please try again later.';
            }
          }
        });
    }
  }
}
