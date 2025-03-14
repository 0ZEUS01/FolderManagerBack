import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, finalize, catchError } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  entityId?: number;
}

export interface RegisterResponse {
  id: number;
  username: string;
  email: string;
  entityId: number;
}

interface AuthResponse {
  id: number;
  username: string;
  email: string;
  entityId: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;
  private readonly TOKEN_KEY = 'auth_token';
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasValidToken());

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    console.log('Environment:', environment);
    console.log('API URL from environment:', this.apiUrl);
    console.log('Registration endpoint will be:', `${this.apiUrl}/auth/register`);
    
    this.currentUserSubject = new BehaviorSubject<User | null>(
      this.getStoredUser()
    );
    this.currentUser$ = this.currentUserSubject.asObservable();

    // Check if we have a valid token on startup
    if (this.hasValidToken()) {
      this.isAuthenticatedSubject.next(true);
    }
  }

  private getStoredUser(): User | null {
    const storedUser = localStorage.getItem('currentUser');
    return storedUser ? JSON.parse(storedUser) : null;
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
  }

  login(username: string, password: string): Observable<AuthResponse> {
    const credentials = btoa(`${username}:${password}`);
    const headers = this.getHeaders().set('Authorization', `Basic ${credentials}`);
    
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, {}, { headers })
      .pipe(
        tap(response => {
          if (response) {
            // Store the credentials as token (since we're using Basic Auth)
            localStorage.setItem(this.TOKEN_KEY, credentials);
            this.isAuthenticatedSubject.next(true);
            
            // Store user info from response
            const user: User = {
              id: response.id,
              username: response.username,
              email: response.email
            };
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUserSubject.next(user);
            
            // Navigate to dashboard
            this.router.navigate(['/dashboard']).then(() => {
              console.log('Navigation to dashboard completed');
            });
          }
        }),
        catchError(error => {
          console.error('Login error in service:', error);
          throw error;
        })
      );
  }

  register(username: string, email: string, password: string): Observable<RegisterResponse> {
    const request: RegisterRequest = {
      username,
      email,
      password,
      entityId: 1
    };
    
    const headers = this.getHeaders();
    const url = `${this.apiUrl}/auth/register`;
    
    console.log('Registration request:', {
      url,
      headers: headers.keys(),
      body: request
    });
    
    return this.http.post<RegisterResponse>(url, request, { 
      headers,
      withCredentials: false
    });
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return this.hasValidToken();
  }

  isAuthenticated$(): Observable<boolean> {
    return this.isAuthenticatedSubject.asObservable();
  }

  private hasValidToken(): boolean {
    const token = this.getToken();
    return !!token;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  updateProfile(username: string, email: string): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/auth/profile`, { username, email })
      .pipe(
        tap(user => {
          // Update the stored user information
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);

          // Update the authentication token with the new username
          const currentToken = this.getToken();
          if (currentToken) {
            const [, password] = atob(currentToken).split(':');
            const newToken = btoa(`${username}:${password}`);
            localStorage.setItem(this.TOKEN_KEY, newToken);
          }
        })
      );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/auth/change-password`, {
      currentPassword,
      newPassword
    }).pipe(
      tap(() => {
        // Update the authentication token with the new password
        const currentToken = this.getToken();
        if (currentToken) {
          const [username] = atob(currentToken).split(':');
          const newToken = btoa(`${username}:${newPassword}`);
          localStorage.setItem(this.TOKEN_KEY, newToken);
        }
      })
    );
  }
}
